/**
 * AdMob identifiers for "Gold Rate Today: Tamil Nadu" (Android).
 * Development builds must use the test IDs: clicking your own live ads can get the
 * AdMob account suspended.
 */

/** Goes into the Android app configuration when the ads SDK is added. */
export const ADMOB_APP_ID = 'ca-app-pub-1915396445330591~9629572765';

const live = {
  homeBanner: 'ca-app-pub-1915396445330591/6888180156',
  calculatorInterstitial: 'ca-app-pub-1915396445330591/4553660855',
  ratesListNative: 'ca-app-pub-1915396445330591/1635853475',
};

/** Google's public sample ad units. They always serve test ads. */
const test: typeof live = {
  homeBanner: 'ca-app-pub-3940256099942544/6300978111',
  calculatorInterstitial: 'ca-app-pub-3940256099942544/1033173712',
  ratesListNative: 'ca-app-pub-3940256099942544/2247696110',
};

export const adUnits = __DEV__ ? test : live;

/**
 * Development-only switch for taking store screenshots without ads:
 * start the bundler with EXPO_PUBLIC_SCREENSHOT_MODE=1. Ignored in release builds.
 */
export const SCREENSHOT_MODE = __DEV__ && process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1';
