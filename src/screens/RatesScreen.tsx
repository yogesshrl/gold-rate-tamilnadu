
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chunky } from '../components/Chunky';
import { Mascot, type Mood } from '../components/Mascot';
import { Burst, CountUp, Rise } from '../components/Motion';
import { NativeAdCard } from '../components/NativeAdCard';
import type { LoadedRates } from '../data/rates';
import type { Strings } from '../i18n';
import { formatRupees, GRAMS_PER_PAVAN } from '../lib/calculator';
import { changeSinceYesterday, staleness, type Change } from '../lib/history';
import { play } from '../sound';
import { colors, font } from '../theme';
import type { Metal } from '../types';

/** `celebrate` goes up by one each time the app is opened from the daily notification. */
type Props = { rates: LoadedRates; t: Strings; celebrate?: number };

/** The coin sound plays once per app session, not every time the tab is opened. */
let coinPlayedThisSession = false;

/** "3 Dec" or "3 டிச" from YYYY-MM-DD. */
function shortDate(iso: string, t: Strings): string {
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${t.months[month - 1]}`;
}

function ChangePill({ change, t, stale }: { change: Change | null; t: Strings; stale: boolean }) {
  if (!change) return null;
  if (change.direction === 'same') {
    return (
      <View style={[styles.pill, { backgroundColor: colors.goldSoft }]}>
        <Text style={[styles.pillText, { color: colors.muted }]}>{t.noChange}</Text>
      </View>
    );
  }
  const isUp = change.direction === 'up';
  return (
    <View style={[styles.pill, { backgroundColor: isUp ? colors.upSoft : colors.downSoft }]}>
      <Text style={[styles.pillText, { color: isUp ? colors.up : colors.down }]}>
        {isUp ? '▲' : '▼'} {formatRupees(Math.abs(change.amount))} ({Math.abs(change.percent)}%) {stale ? t.sincePrevious : t.sinceYesterday}
      </Text>
    </View>
  );
}

export function RatesScreen({ rates, t, celebrate = 0 }: Props) {
  const { file, origin } = rates;
  const latest = file.history[file.history.length - 1];

  // Before today's rate arrives, the newest saved rate is from an earlier day. Say so, and do
  // not present that day's change as if it happened today.
  const stale = staleness(latest.date, new Date());
  const goldChange = changeSinceYesterday(file.history, 'gold22');
  let mood: Mood = 'hello';
  let message = t.mascotHello;
  if (stale) {
    mood = 'calm';
    message = t.mascotWaiting;
  } else if (goldChange?.direction === 'up') {
    mood = 'up';
    message = t.mascotUp.replace('{amount}', formatRupees(Math.abs(goldChange.amount)));
  } else if (goldChange?.direction === 'down') {
    mood = 'down';
    message = t.mascotDown.replace('{amount}', formatRupees(Math.abs(goldChange.amount)));
  } else if (goldChange?.direction === 'same') {
    mood = 'calm';
    message = t.mascotSame;
  }

  // Opened from the notification: the coin sound now, the mascot pops (it is re-keyed) and
  // confetti bursts from it.
  useEffect(() => {
    if (celebrate === 0) return;
    coinPlayedThisSession = true;
    play('coin');
  }, [celebrate]);

  const onFirstCountDone = () => {
    if (coinPlayedThisSession) return;
    coinPlayedThisSession = true;
    play('coin');
  };

  const card = (metal: Metal, title: string, bigUnit: string, multiplier: number, index: number) => (
    <Rise index={index + 1} key={metal}>
      <Chunky style={styles.card}>
        <Text style={styles.cardTitle}>{title}</Text>
        <CountUp
          value={latest[metal]}
          decimals={metal === 'silver' ? 2 : 0}
          style={styles.hero}
          onDone={index === 0 ? onFirstCountDone : undefined}
        />
        <Text style={styles.unit}>{t.perGram}</Text>
        <ChangePill change={changeSinceYesterday(file.history, metal)} t={t} stale={stale !== null} />
        <View style={styles.row}>
          <Text style={styles.rowLabel}>{bigUnit}</Text>
          <Text style={styles.rowValue}>{formatRupees(latest[metal] * multiplier)}</Text>
        </View>
      </Chunky>
    </Rise>
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {file.sample && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>{t.sampleWarning}</Text>
        </View>
      )}
      {origin === 'cache' && <Text style={styles.note}>{t.offlineNote}</Text>}

      {stale && (
        <View style={styles.stale} accessibilityRole="text">
          <Text style={styles.staleText}>
            {(stale.daysBehind === 1 && stale.beforeUpdate ? t.staleBeforeUpdate : t.staleLate).replace(
              '{date}',
              shortDate(latest.date, t),
            )}
          </Text>
        </View>
      )}

      <Rise index={0}>
        <View style={styles.hello}>
          <View>
            <Mascot key={celebrate} mood={mood} size={92} />
            <Burst trigger={celebrate} />
          </View>
          <View style={styles.bubble}>
            <View style={styles.bubbleTail} />
            <Text style={styles.bubbleText}>{message}</Text>
          </View>
        </View>
      </Rise>

      {card('gold22', t.gold22, t.perPavan, GRAMS_PER_PAVAN, 0)}
      {card('gold24', t.gold24, t.perPavan, GRAMS_PER_PAVAN, 1)}
      {card('silver', t.silver, t.perKg, 1000, 2)}

      <NativeAdCard />

      <Text style={styles.note}>{t.ratesNote}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  hello: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bubble: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bubbleTail: {
    position: 'absolute',
    left: -9,
    top: 20,
    width: 16,
    height: 16,
    backgroundColor: colors.card,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  bubbleText: { fontSize: font.body, fontWeight: '700', color: colors.text },
  card: { padding: 18 },
  cardTitle: { fontSize: font.body, color: colors.gold, fontWeight: '800' },
  hero: { fontSize: font.hero, color: colors.text, fontWeight: '900', marginTop: 2 },
  unit: { fontSize: font.small, color: colors.muted, fontWeight: '600' },
  pill: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, marginTop: 10 },
  pillText: { fontSize: font.small, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: colors.border,
  },
  rowLabel: { fontSize: font.body, color: colors.muted, fontWeight: '600' },
  rowValue: { fontSize: font.body, color: colors.text, fontWeight: '800' },
  warning: { backgroundColor: colors.warningBg, borderRadius: 14, padding: 12 },
  warningText: { color: colors.warningText, fontSize: font.small, fontWeight: '700' },
  note: { fontSize: font.small, color: colors.muted },
  stale: {
    backgroundColor: colors.goldSoft,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  staleText: { fontSize: font.small, color: colors.text, fontWeight: '700' },
});
