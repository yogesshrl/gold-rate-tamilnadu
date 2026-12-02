import { StyleSheet, Text, View } from 'react-native';
import {
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  NativeMediaView,
  useNativeAd,
} from 'react-native-google-mobile-ads';
import { adUnits, SCREENSHOT_MODE } from '../ads';
import { colors, font } from '../theme';

/** An ad styled like the rate cards, always labelled "Ad". Renders nothing until an ad loads. */
export function NativeAdCard() {
  const { nativeAd } = useNativeAd({ adUnitId: SCREENSHOT_MODE ? null : adUnits.ratesListNative });
  if (!nativeAd) return null;

  return (
    <NativeAdView nativeAd={nativeAd} style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.badge}>Ad</Text>
        <NativeAsset assetType={NativeAssetType.HEADLINE}>
          <Text style={styles.headline} numberOfLines={2}>
            {nativeAd.headline}
          </Text>
        </NativeAsset>
      </View>
      <NativeMediaView style={styles.media} />
      {nativeAd.body ? (
        <NativeAsset assetType={NativeAssetType.BODY}>
          <Text style={styles.body} numberOfLines={3}>
            {nativeAd.body}
          </Text>
        </NativeAsset>
      ) : null}
      {nativeAd.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <Text style={styles.cta}>{nativeAd.callToAction}</Text>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  badge: {
    fontSize: font.small,
    fontWeight: '700',
    color: colors.warningText,
    backgroundColor: colors.warningBg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  headline: { flex: 1, fontSize: font.body, fontWeight: '700', color: colors.text },
  media: { width: '100%', aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden' },
  body: { fontSize: font.small, color: colors.muted },
  cta: {
    fontSize: font.body,
    fontWeight: '700',
    color: '#FFFFFF',
    backgroundColor: colors.gold,
    borderRadius: 12,
    textAlign: 'center',
    paddingVertical: 12,
    minHeight: 48,
    overflow: 'hidden',
  },
});
