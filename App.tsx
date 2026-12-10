import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StatusBar as NativeStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import mobileAds, { useInterstitialAd } from 'react-native-google-mobile-ads';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { adUnits, SCREENSHOT_MODE } from './src/ads';
import { track } from './src/analytics';
import { AdBanner } from './src/components/AdBanner';
import { Chunky, palettes } from './src/components/Chunky';
import { CalculatorIcon, HistoryIcon, RatesIcon, SpeakerIcon } from './src/components/Icons';
import { MorphLoader, showToast, StreakRing, ToastHost } from './src/components/VectorMotion';
import { loadRates, type LoadedRates } from './src/data/rates';
import { strings, type Lang } from './src/i18n';
import { localDate, mayShowFullScreenAd } from './src/lib/adCap';
import { EMPTY_STREAK, parseStreak, recordVisit, WEEKLY_GOAL, weeklyProgress, type Streak } from './src/lib/streak';
import { CalculatorScreen } from './src/screens/CalculatorScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { RatesScreen } from './src/screens/RatesScreen';
import { setUpDailyRateNotification, useDailyRateNotificationTap } from './src/push';
import { initSounds, play, setMuted } from './src/sound';
import { colors, font } from './src/theme';

type Tab = 'rates' | 'calculator' | 'history';
const LANG_KEY = 'language-v1';
const LAST_FULL_SCREEN_AD_KEY = 'last-full-screen-ad-date-v1';
const STREAK_KEY = 'streak-v1';

/** Flame and day count. Pops when the count changes. */
function StreakBadge({ count, label, goalLabel }: { count: number; label: string; goalLabel: string }) {
  const pop = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (count === 0) return;
    pop.setValue(0.6);
    Animated.spring(pop, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }).start();
  }, [count, pop]);
  return (
    <View style={styles.streak} accessible accessibilityLabel={label + '. ' + goalLabel}>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <StreakRing count={count} />
      </Animated.View>
      <Text style={styles.streakText}>{label}</Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <GoldRateApp />
    </SafeAreaProvider>
  );
}

function GoldRateApp() {
  // Bottom inset is ~48dp with 3-button navigation and small with gesture navigation.
  const insets = useSafeAreaInsets();
  const [lang, setLang] = useState<Lang>('ta');
  const [tab, setTab] = useState<Tab>('rates');
  const [rates, setRates] = useState<LoadedRates | null>(null);
  const [failed, setFailed] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [streak, setStreak] = useState<Streak>(EMPTY_STREAK);
  const t = strings[lang];
  const langRef = useRef(lang);
  langRef.current = lang;

  const [adsReady, setAdsReady] = useState(false);
  const interstitial = useInterstitialAd({ adUnitId: adUnits.calculatorInterstitial, autoLoad: adsReady });
  const sessionStartedAt = useRef(Date.now());
  const usedCalculator = useRef(false);

  useEffect(() => {
    if (SCREENSHOT_MODE) return;
    mobileAds()
      .initialize()
      .then(() => setAdsReady(true))
      .catch(() => {});
  }, []);

  // Sounds, then the daily streak (which celebrates a continued streak with a sound).
  useEffect(() => {
    let celebrate: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const wasMuted = await initSounds();
      setMutedState(wasMuted);
      try {
        const saved = parseStreak(await AsyncStorage.getItem(STREAK_KEY));
        const { streak: next, isNewDay } = recordVisit(saved, localDate(new Date()));
        setStreak(next);
        if (isNewDay) {
          await AsyncStorage.setItem(STREAK_KEY, JSON.stringify(next));
          track.streakDay(next.count);
          if (next.count > 1) {
            celebrate = setTimeout(() => {
              play('success');
              showToast(strings[langRef.current].toastStreak.replace('{n}', String(next.count)), 'streak');
            }, 1400);
          }
        }
      } catch {
        // A storage problem only means no streak today.
      }
    })();
    return () => clearTimeout(celebrate);
  }, []);

  /** Leaving the calculator after using it is the one place a full-screen ad may appear. */
  const changeTab = async (next: Tab) => {
    const leavingCalculator = tab === 'calculator' && next !== 'calculator';
    setTab(next);
    if (next !== tab) track.tab(next);
    if (!leavingCalculator || !usedCalculator.current || interstitial.status !== 'loaded') return;
    try {
      const today = localDate(new Date());
      const lastShownDate = await AsyncStorage.getItem(LAST_FULL_SCREEN_AD_KEY);
      const allowed = mayShowFullScreenAd({
        lastShownDate,
        today,
        sessionStartedAt: sessionStartedAt.current,
        now: Date.now(),
      });
      if (!allowed) return;
      await AsyncStorage.setItem(LAST_FULL_SCREEN_AD_KEY, today);
      usedCalculator.current = false;
      interstitial.show();
    } catch {
      // An ad failing to show must never interrupt the app.
    }
  };

  const load = useCallback(() => {
    setFailed(false);
    loadRates()
      .then(setRates)
      .catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    load();
    AsyncStorage.getItem(LANG_KEY)
      .then((saved) => {
        const initial: Lang = saved === 'en' ? 'en' : 'ta';
        setLang(initial);
        track.language(initial, false);
        track.tab('rates');
      })
      .catch(() => {});
  }, [load]);

  // The daily rate notification. Asked once, a moment after the rates appear so the first
  // thing people see is the rate, not a permission dialog. Re-registers on a language change.
  const ratesShown = rates !== null;
  useEffect(() => {
    if (!ratesShown || SCREENSHOT_MODE) return;
    const timer = setTimeout(() => setUpDailyRateNotification(lang, strings[lang].notificationChannel), 2500);
    return () => clearTimeout(timer);
  }, [ratesShown, lang]);

  // Opening the app from the notification lands on the rates with a little celebration.
  const [celebrate, setCelebrate] = useState(0);
  const onNotificationOpen = useCallback((mood: string) => {
    track.notificationOpen(mood);
    setTab('rates');
    setCelebrate((n) => n + 1);
  }, []);
  useDailyRateNotificationTap(onNotificationOpen);

  const switchLang = () => {
    const next: Lang = lang === 'ta' ? 'en' : 'ta';
    setLang(next);
    track.language(next, true);
    AsyncStorage.setItem(LANG_KEY, next).catch(() => {});
  };

  const toggleSound = () => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
    if (!next) play('tap');
  };

  const markCalculatorUsed = useCallback(() => {
    if (!usedCalculator.current) track.billCalculated();
    usedCalculator.current = true;
  }, []);

  const tabs = [
    { key: 'rates' as const, label: t.tabRates, Icon: RatesIcon },
    { key: 'calculator' as const, label: t.tabCalculator, Icon: CalculatorIcon },
    { key: 'history' as const, label: t.tabHistory, Icon: HistoryIcon },
  ];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.appName}>{t.appName}</Text>
          <Text style={styles.region}>{t.region}</Text>
        </View>
        <Chunky
          onPress={switchLang}
          palette={palettes.soft}
          style={styles.headerButton}
          accessibilityLabel={lang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்று'}
        >
          <Text style={styles.langText}>{lang === 'ta' ? 'English' : 'தமிழ்'}</Text>
        </Chunky>
      </View>

      <View style={styles.subHeader}>
        <StreakBadge
          count={streak.count}
          label={t.streak.replace('{n}', String(streak.count))}
          goalLabel={t.weeklyGoal.replace('{n}', String(Math.round(weeklyProgress(streak.count) * WEEKLY_GOAL)))}
        />
        <Chunky
          onPress={toggleSound}
          sound={null}
          style={styles.iconButton}
          accessibilityRole="switch"
          accessibilityState={{ checked: !muted }}
          accessibilityLabel={muted ? t.soundOff : t.soundOn}
        >
          <SpeakerIcon color={muted ? colors.muted : colors.text} muted={muted} />
        </Chunky>
      </View>

      <View style={styles.body}>
        {!rates && !failed && (
          <View style={styles.center}>
            <MorphLoader />
            <Text style={styles.message}>{t.loading}</Text>
          </View>
        )}
        {failed && (
          <View style={styles.center}>
            <Text style={styles.message}>{t.loadFailed}</Text>
            <Chunky onPress={load} palette={palettes.gold} style={styles.headerButton}>
              <Text style={styles.langText}>{t.retry}</Text>
            </Chunky>
          </View>
        )}
        {rates && tab === 'rates' && <RatesScreen rates={rates} t={t} celebrate={celebrate} />}
        {rates && tab === 'calculator' && <CalculatorScreen rates={rates} t={t} onBill={markCalculatorUsed} />}
        {rates && tab === 'history' && <HistoryScreen rates={rates} t={t} />}
      </View>

      {adsReady && rates && tab !== 'calculator' && <AdBanner />}

      <View style={[styles.tabBar, { paddingBottom: 10 + insets.bottom }]} accessibilityRole="tablist">
        {tabs.map(({ key, label, Icon }) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => {
                if (!active) play('tap');
                changeTab(key);
              }}
              style={styles.tabButton}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
            >
              <View style={[styles.tabPill, active && styles.tabPillActive]}>
                <Icon color={active ? colors.brandEdge : '#BBAA88'} />
              </View>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ToastHost />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingTop: NativeStatusBar.currentHeight ?? 0 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  headerText: { flex: 1 },
  appName: { fontSize: font.large, fontWeight: '900', color: colors.text },
  region: { fontSize: font.small, color: colors.muted, fontWeight: '600' },
  headerButton: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langText: { fontSize: font.body, fontWeight: '800', color: colors.text },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streakText: { fontSize: font.body, fontWeight: '800', color: '#D9640B' },
  iconButton: { width: 52, minHeight: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  message: { fontSize: font.body, color: colors.muted, textAlign: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 2,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
    paddingTop: 8,
    paddingBottom: 18,
  },
  tabButton: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 4 },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  tabPillActive: { backgroundColor: colors.goldSoft, borderColor: colors.brand },
  tabLabel: { fontSize: font.small, color: colors.muted, fontWeight: '700' },
  tabLabelActive: { color: colors.gold, fontWeight: '900' },
});
