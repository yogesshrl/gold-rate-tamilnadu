import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef } from 'react';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Lang } from './i18n';

/**
 * The daily gold rate notification. The server (supabase/functions/gold-rates) sends one push a
 * day after it saves the new rate: "Gold is up ₹60 today". This file asks for permission once,
 * gets the phone's Expo push token and registers it, with the app language, so the message
 * arrives in Tamil or English. No account or personal details are sent.
 */

const REGISTER_URL = 'https://utdftlznonjuqtopmwou.supabase.co/functions/v1/gold-push-register';
/** Must match PUSH_CHANNEL in the server function. */
const CHANNEL_ID = 'gold-rate-daily';
/** The language last registered with the server, so a language change re-registers. */
const REGISTERED_KEY = 'push-registered-lang-v1';
const ASKED_KEY = 'push-permission-asked-v1';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(channelName: string) {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: channelName,
    importance: Notifications.AndroidImportance.HIGH,
  });
}

/**
 * Asks for notification permission the first time only (Android shows its own dialog), then
 * registers this phone for the daily rate in `lang`. Safe to call on every launch and after a
 * language change: it does nothing when already registered in that language. Never throws.
 */
export async function setUpDailyRateNotification(lang: Lang, channelName: string): Promise<void> {
  try {
    await ensureChannel(channelName);

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      if (await AsyncStorage.getItem(ASKED_KEY)) return;
      await AsyncStorage.setItem(ASKED_KEY, '1');
      ({ status } = await Notifications.requestPermissionsAsync());
      if (status !== 'granted') return;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });

    const registered = await AsyncStorage.getItem(REGISTERED_KEY);
    if (registered === `${lang}:${token}`) return;

    const res = await fetch(REGISTER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, lang }),
    });
    if (res.ok) await AsyncStorage.setItem(REGISTERED_KEY, `${lang}:${token}`);
  } catch {
    // Notifications are a bonus: no network, no Google Play services or a denied
    // permission must never affect the rates.
  }
}

/**
 * Calls `onOpen` once each time the app is opened by tapping the daily rate notification,
 * including a tap that cold-starts the app.
 */
export function useDailyRateNotificationTap(onOpen: (mood: string) => void) {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    if (content.data?.kind !== 'daily-rate' || handled.current === identifier) return;
    handled.current = identifier;
    onOpen(typeof content.data?.mood === 'string' ? content.data.mood : 'unknown');
  }, [response, onOpen]);
}
