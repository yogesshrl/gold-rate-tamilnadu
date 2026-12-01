import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { formatRupees } from '../lib/calculator';

/** A rupee amount that counts up from zero when it first appears or changes. */
export function CountUp({
  value,
  decimals = 0,
  style,
  duration = 800,
  onDone,
}: {
  value: number;
  decimals?: number;
  style?: StyleProp<TextStyle>;
  duration?: number;
  onDone?: () => void;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    progress.setValue(0);
    const id = progress.addListener(({ value: p }) => setShown(p * value));
    Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        setShown(value);
        onDone?.();
      }
    });
    return () => progress.removeListener(id);
    // onDone is intentionally excluded: a new callback must not restart the count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration, progress]);

  return (
    <Text style={style} accessibilityLabel={formatRupees(value, decimals)}>
      {formatRupees(shown, decimals)}
    </Text>
  );
}

/** Slides and fades its children in, delayed by `index` so lists cascade. */
export function Rise({ index = 0, children }: { index?: number; children: ReactNode }) {
  const appear = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      delay: index * 90,
      friction: 7,
      tension: 70,
      useNativeDriver: true,
    }).start();
  }, [appear, index]);
  const translateY = appear.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return <Animated.View style={{ opacity: appear, transform: [{ translateY }] }}>{children}</Animated.View>;
}

const BURST_COLORS = ['#F4B90B', '#FF7A1A', '#1E8E47', '#4C8DF6', '#E84A8A', '#FFD95A'];
const PIECES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const distance = 70 + (i % 4) * 18;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 30,
    color: BURST_COLORS[i % BURST_COLORS.length],
    round: i % 3 === 0,
    spin: (i % 2 ? 1 : -1) * (180 + i * 20),
  };
});

/** Confetti that bursts outward from the centre each time `trigger` increases. */
export function Burst({ trigger }: { trigger: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (trigger === 0) return;
    setVisible(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => setVisible(false));
  }, [trigger, progress]);

  if (!visible) return null;
  return (
    <View pointerEvents="none" style={styles.burst}>
      {PIECES.map((piece, i) => {
        const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, piece.x] });
        // Rise, then fall a little as if pulled by gravity.
        const translateY = progress.interpolate({
          inputRange: [0, 0.6, 1],
          outputRange: [0, piece.y, piece.y + 40],
        });
        const rotate = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${piece.spin}deg`] });
        const opacity = progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
        return (
          <Animated.View
            key={i}
            style={[
              styles.piece,
              piece.round && styles.round,
              { backgroundColor: piece.color, opacity, transform: [{ translateX }, { translateY }, { rotate }] },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  burst: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  piece: { position: 'absolute', width: 10, height: 14, borderRadius: 3 },
  round: { width: 11, height: 11, borderRadius: 6 },
});
