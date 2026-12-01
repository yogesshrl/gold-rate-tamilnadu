import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

const SOURCES = {
  tap: require('../assets/sounds/tap.wav'),
  coin: require('../assets/sounds/coin.wav'),
  success: require('../assets/sounds/success.wav'),
};

export type SoundName = keyof typeof SOURCES;

const VOLUME: Record<SoundName, number> = { tap: 0.35, coin: 0.6, success: 0.7 };
const MUTE_KEY = 'sound-muted-v1';

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let muted = false;

/** Loads the sounds once and returns whether the user muted them earlier. */
export async function initSounds(): Promise<boolean> {
  try {
    muted = (await AsyncStorage.getItem(MUTE_KEY)) === '1';
  } catch {}
  for (const name of Object.keys(SOURCES) as SoundName[]) {
    if (players[name]) continue;
    try {
      const player = createAudioPlayer(SOURCES[name]);
      player.volume = VOLUME[name];
      players[name] = player;
    } catch {}
  }
  return muted;
}

/** Plays a sound from the start. Sound problems never interrupt the app. */
export function play(name: SoundName) {
  if (muted) return;
  const player = players[name];
  if (!player) return;
  try {
    if (player.currentTime > 0) {
      player.seekTo(0).then(() => player.play()).catch(() => {});
    } else {
      player.play();
    }
  } catch {}
}

export function isMuted() {
  return muted;
}

export async function setMuted(value: boolean) {
  muted = value;
  try {
    await AsyncStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {}
}
