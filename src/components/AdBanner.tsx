import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { adUnits } from '../ads';
import { colors } from '../theme';

/**
 * Standard 320x50 banner pinned above the tab bar. The adaptive size reserved a much
 * taller slot and letterboxed smaller ads in black. Takes no space when no ad is available.
 */
export function AdBanner() {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <View style={styles.wrap}>
      <BannerAd
        unitId={adUnits.homeBanner}
        size={BannerAdSize.BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', backgroundColor: colors.background },
});
