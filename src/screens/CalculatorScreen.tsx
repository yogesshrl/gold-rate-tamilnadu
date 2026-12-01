import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Chunky, palettes } from '../components/Chunky';
import { Mascot } from '../components/Mascot';
import { Burst } from '../components/Motion';
import type { LoadedRates } from '../data/rates';
import type { Strings } from '../i18n';
import { calculateBill, formatRupees, GRAMS_PER_PAVAN, parseAmount } from '../lib/calculator';
import { play } from '../sound';
import { colors, font } from '../theme';

type Props = { rates: LoadedRates; t: Strings; onBill?: () => void };

export function CalculatorScreen({ rates, t, onBill }: Props) {
  const latest = rates.file.history[rates.file.history.length - 1];
  const [weight, setWeight] = useState('');
  const [rate, setRate] = useState(String(latest.gold22));
  const [wastage, setWastage] = useState('10');
  const [making, setMaking] = useState('0');
  const [gst, setGst] = useState('3');
  const [burst, setBurst] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const billY = useRef(0);

  /** Chips fill the weight without the keyboard, so bring the bill into view. */
  const pickWeight = (grams: number) => {
    setWeight(String(grams));
    setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, billY.current - 120), animated: true }), 60);
  };

  const bill = calculateBill({
    weightGrams: parseAmount(weight),
    ratePerGram: parseAmount(rate),
    wastagePercent: parseAmount(wastage),
    makingPerGram: parseAmount(making),
    gstPercent: parseAmount(gst),
  });

  // Celebrate only when a bill first appears, not on every keystroke after that.
  const hasBill = bill !== null;
  const hadBill = useRef(false);
  useEffect(() => {
    if (hasBill && !hadBill.current) {
      play('success');
      setBurst((n) => n + 1);
      onBill?.();
    }
    hadBill.current = hasBill;
  }, [hasBill, onBill]);

  const chips = [
    { label: `1 ${t.gramShort}`, grams: 1 },
    { label: `4 ${t.gramShort}`, grams: 4 },
    { label: `1 ${t.pavanShort}`, grams: GRAMS_PER_PAVAN },
    { label: `2 ${t.pavanShort}`, grams: GRAMS_PER_PAVAN * 2 },
  ];

  const field = (label: string, value: string, onChange: (text: string) => void) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        accessibilityLabel={label}
        selectTextOnFocus
      />
    </View>
  );

  const line = (label: string, amount: number) => (
    <View style={styles.line}>
      <Text style={styles.lineLabel}>{label}</Text>
      <Text style={styles.lineValue}>{formatRupees(amount, 2)}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.titleRow}>
          <Mascot mood={bill ? 'cheer' : 'calm'} size={64} />
          <Text style={styles.title}>{bill ? t.mascotBill : t.calcTitle}</Text>
        </View>

        {field(t.weight, weight, setWeight)}
        <View style={styles.chips}>
          {chips.map((chip) => (
            <Chunky
              key={chip.label}
              palette={parseAmount(weight) === chip.grams ? palettes.gold : palettes.plain}
              style={styles.chip}
              onPress={() => pickWeight(chip.grams)}
              accessibilityLabel={chip.label}
            >
              <Text style={styles.chipText}>{chip.label}</Text>
            </Chunky>
          ))}
        </View>
        {field(t.rate, rate, setRate)}
        {field(t.wastage, wastage, setWastage)}
        {field(t.making, making, setMaking)}
        {field(t.gst, gst, setGst)}

        <View onLayout={(e) => (billY.current = e.nativeEvent.layout.y)}>
          <Chunky palette={bill ? palettes.soft : palettes.plain} style={styles.card}>
            {bill ? (
              <>
                {line(t.goldValue, bill.goldValue)}
                {line(t.wastageAmount, bill.wastage)}
                {line(t.makingAmount, bill.making)}
                {line(t.gstAmount, bill.gst)}
                <View style={[styles.line, styles.totalLine]}>
                  <Text style={styles.totalLabel}>{t.total}</Text>
                  <Text style={styles.totalValue}>{formatRupees(bill.total, 2)}</Text>
                </View>
              </>
            ) : (
              <Text style={styles.hint}>{t.calcHint}</Text>
            )}
          </Chunky>
          <Burst trigger={burst} />
        </View>
        <Text style={styles.hint}>{t.calcNote}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 12, paddingBottom: 28 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 10 },
  title: { flex: 1, fontSize: font.large, fontWeight: '900', color: colors.text },
  field: { gap: 6 },
  label: { fontSize: font.body, color: colors.muted, fontWeight: '700' },
  input: {
    backgroundColor: colors.card,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    borderBottomColor: colors.edge,
    borderRadius: 16,
    paddingHorizontal: 14,
    minHeight: 56,
    fontSize: font.large,
    fontWeight: '700',
    color: colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 14 },
  chipText: { fontSize: font.body, fontWeight: '800', color: colors.text },
  card: { padding: 18, gap: 10 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  lineLabel: { fontSize: font.body, color: colors.muted, fontWeight: '600' },
  lineValue: { fontSize: font.body, color: colors.text, fontWeight: '700' },
  totalLine: { borderTopWidth: 2, borderTopColor: '#F3D98A', paddingTop: 12 },
  totalLabel: { fontSize: font.large, color: colors.text, fontWeight: '900' },
  totalValue: { fontSize: font.large, color: colors.gold, fontWeight: '900' },
  hint: { fontSize: font.small, color: colors.muted },
});
