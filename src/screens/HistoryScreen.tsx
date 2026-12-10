import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { Chunky, palettes } from '../components/Chunky';
import { Rise } from '../components/Motion';
import type { LoadedRates } from '../data/rates';
import type { Strings } from '../i18n';
import { formatRupees, GRAMS_PER_PAVAN } from '../lib/calculator';
import { barIndexAt, lastDays, lookback, shortDate } from '../lib/history';
import { play } from '../sound';
import { colors, font } from '../theme';

type Props = { rates: LoadedRates; t: Strings };

const RANGES = [7, 30, 90] as const;
const CHART_HEIGHT = 150;

export function HistoryScreen({ rates, t }: Props) {
  const { history } = rates.file;
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const days = lastDays(history, range);
  const values = days.map((d) => d.gold22);
  const high = Math.max(...values);
  const low = Math.min(...values);
  const span = high - low || 1;
  const rangeLabel = { 7: t.days7, 30: t.days30, 90: t.days90 };

  // Touch-and-slide readout: which bar the finger is on (null = show latest day).
  const [picked, setPicked] = useState<number | null>(null);
  const chartWidth = useRef(0);
  const pickAt = (e: GestureResponderEvent) => {
    const i = barIndexAt(e.nativeEvent.locationX, chartWidth.current, days.length);
    if (i !== picked) setPicked(i);
  };
  const shown = days[picked ?? days.length - 1];

  // Bars grow up from the bottom each time the range changes.
  const grow = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    grow.setValue(0);
    setPicked(null);
    Animated.timing(grow, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: false,
    }).start();
  }, [range, grow]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>
        {t.historyTitle} · {t.gold22}
      </Text>

      <View style={styles.tabs}>
        {RANGES.map((r) => (
          <Chunky
            key={r}
            onPress={() => setRange(r)}
            palette={range === r ? palettes.gold : palettes.plain}
            style={styles.tab}
            accessibilityState={{ selected: range === r }}
          >
            <Text style={styles.tabText}>{rangeLabel[r]}</Text>
          </Chunky>
        ))}
      </View>

      <Chunky style={styles.card}>
        {shown && (
          <View style={styles.readout}>
            <View>
              <Text style={styles.readoutDate}>{shortDate(shown.date, t.months)}</Text>
              <Text style={styles.muted}>{t.perGram}</Text>
            </View>
            <View style={styles.readoutRight}>
              <Text style={styles.readoutPrice}>{formatRupees(shown.gold22)}</Text>
              <Text style={styles.muted}>
                {t.perPavan} {formatRupees(shown.gold22 * GRAMS_PER_PAVAN)}
              </Text>
            </View>
          </View>
        )}
        <View
          style={styles.chart}
          onLayout={(e) => (chartWidth.current = e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(e) => {
            play('tap');
            pickAt(e);
          }}
          onResponderMove={pickAt}
          accessible
          accessibilityLabel={`${t.highest} ${formatRupees(high)}, ${t.lowest} ${formatRupees(low)}`}
        >
          {days.map((d, i) => {
            const target = 14 + ((d.gold22 - low) / span) * (CHART_HEIGHT - 14);
            const isPicked = i === (picked ?? days.length - 1);
            return (
              <Animated.View
                key={d.date}
                pointerEvents="none"
                style={[
                  styles.bar,
                  picked !== null && !isPicked && styles.barDim,
                  isPicked && styles.barLatest,
                  { height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, target] }) },
                ]}
              />
            );
          })}
        </View>
        <View style={styles.line}>
          <Text style={styles.muted}>{days[0] && shortDate(days[0].date, t.months)}</Text>
          <Text style={styles.muted}>{days.length > 0 && shortDate(days[days.length - 1].date, t.months)}</Text>
        </View>
        <Text style={styles.hint}>{t.chartHint}</Text>
        <View style={styles.line}>
          <Text style={styles.muted}>{t.highest}</Text>
          <Text style={styles.body}>{formatRupees(high)}</Text>
        </View>
        <View style={styles.line}>
          <Text style={styles.muted}>{t.lowest}</Text>
          <Text style={styles.body}>{formatRupees(low)}</Text>
        </View>
      </Chunky>

      <Text style={styles.title}>{t.lookbackTitle}</Text>
      {RANGES.map((daysAgo, index) => {
        const result = lookback(history, 'gold22', GRAMS_PER_PAVAN, daysAgo);
        if (!result) {
          return (
            <Rise index={index} key={daysAgo}>
              <Chunky style={styles.card}>
                <Text style={styles.body}>
                  {daysAgo} {t.daysAgo}
                </Text>
                <Text style={styles.muted}>{t.notEnoughHistory}</Text>
              </Chunky>
            </Rise>
          );
        }
        const { change } = result;
        const isUp = change.direction === 'up';
        const isDown = change.direction === 'down';
        const color = isUp ? colors.up : isDown ? colors.down : colors.muted;
        const palette = isUp ? palettes.up : isDown ? palettes.down : palettes.plain;
        const arrow = isUp ? '▲' : isDown ? '▼' : '';
        const word = isUp ? t.up : isDown ? t.down : t.noChange;
        return (
          <Rise index={index} key={daysAgo}>
            <Chunky style={styles.card} palette={palette}>
              <Text style={styles.body}>
                {daysAgo} {t.daysAgo} ({result.boughtOn})
              </Text>
              <View style={styles.line}>
                <Text style={styles.muted}>{t.paidThen}</Text>
                <Text style={styles.body}>{formatRupees(result.thenValue)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.muted}>{t.worthNow}</Text>
                <Text style={styles.body}>{formatRupees(result.nowValue)}</Text>
              </View>
              <Text style={[styles.changeText, { color }]}>
                {arrow} {formatRupees(Math.abs(change.amount))} {word} ({Math.abs(change.percent)}%)
              </Text>
            </Chunky>
          </Rise>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 28 },
  title: { fontSize: font.large, fontWeight: '900', color: colors.text },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  tabText: { fontSize: font.body, color: colors.text, fontWeight: '800' },
  card: { padding: 16, gap: 8 },
  chart: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { flex: 1, backgroundColor: colors.brand, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barLatest: { backgroundColor: colors.brandEdge },
  barDim: { opacity: 0.45 },
  readout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: 4 },
  readoutRight: { alignItems: 'flex-end' },
  readoutDate: { fontSize: font.large, fontWeight: '900', color: colors.text },
  readoutPrice: { fontSize: font.large, fontWeight: '900', color: colors.brandEdge },
  hint: { fontSize: font.small, color: colors.muted, textAlign: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  body: { fontSize: font.body, color: colors.text, fontWeight: '700' },
  muted: { fontSize: font.small, color: colors.muted, fontWeight: '600' },
  changeText: { fontSize: font.body, fontWeight: '900' },
});
