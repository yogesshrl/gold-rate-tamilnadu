/**
 * Original vector animations inspired by common motion-design patterns
 * (morphing loaders, starbursts, progress rings, pop-in notifications).
 * Everything is drawn with react-native-svg and React Native's Animated API,
 * so the graphics stay sharp, transparent and only a few kilobytes.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StatusBar, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { weeklyProgress } from '../lib/streak';
import { FlameIcon } from './Icons';
import { colors, font } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/* ------------------------------------------------------------------ */
/* Morph loader: eight gold petals with a highlight that runs around.  */
/* ------------------------------------------------------------------ */

const PETALS = 8;

export function MorphLoader({ size = 72 }: { size?: number }) {
  const cycle = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const a = Animated.loop(
      Animated.timing(cycle, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }),
    );
    const b = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 4200, easing: Easing.linear, useNativeDriver: true }),
    );
    a.start();
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
  }, [cycle, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const petalW = size * 0.2;
  const petalH = size * 0.32;
  const steps = Array.from({ length: PETALS + 1 }, (_, k) => k / PETALS);

  return (
    <Animated.View
      style={{ width: size, height: size, transform: [{ rotate }] }}
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      {Array.from({ length: PETALS }, (_, i) => {
        // Each petal is brightest when the moving highlight passes its slot.
        const opacity = cycle.interpolate({
          inputRange: steps,
          outputRange: steps.map((_, k) => (k % PETALS === i ? 1 : 0.28)),
        });
        const scale = cycle.interpolate({
          inputRange: steps,
          outputRange: steps.map((_, k) => (k % PETALS === i ? 1.12 : 0.82)),
        });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: size / 2 - petalW / 2,
              top: size / 2 - petalH / 2,
              width: petalW,
              height: petalH,
              borderRadius: petalW / 2,
              backgroundColor: i % 2 ? colors.brand : colors.brandEdge,
              opacity,
              transform: [
                { rotate: `${(360 / PETALS) * i}deg` },
                { translateY: -size * 0.32 },
                { scale },
              ],
            }}
          />
        );
      })}
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Starburst: a slowly spinning spiky star that pops in behind things. */
/* ------------------------------------------------------------------ */

function starPath(points: number, outer: number, inner: number, cx = 50, cy = 50) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)} `;
  }
  return d + 'Z';
}

const OUTER_STAR = starPath(14, 50, 39);
const INNER_STAR = starPath(14, 40, 33);

export function Starburst({ size }: { size: number }) {
  const spin = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin, pop]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        opacity: pop,
        transform: [{ rotate }, { scale: pop }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path d={OUTER_STAR} fill="#FFE39A" />
        <Path d={INNER_STAR} fill="#FFF2C9" />
      </Svg>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Streak ring: progress toward a weekly goal, with the flame inside.  */
/* ------------------------------------------------------------------ */

export function StreakRing({ count, size = 42 }: { count: number; size?: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  const fill = weeklyProgress(count);
  const r = 16;
  const circumference = 2 * Math.PI * r;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: fill,
      duration: 1000,
      delay: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [fill, progress]);

  const dashOffset = progress.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" style={StyleSheet.absoluteFill}>
        <Circle cx="20" cy="20" r={r} stroke="#F3E3C0" strokeWidth="4" fill="none" />
        <AnimatedCircle
          cx="20"
          cy="20"
          r={r}
          stroke="#FF7A1A"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 20 20)"
        />
      </Svg>
      <FlameIcon size={size * 0.5} lit={count > 0} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Pop-in notification that drops from the top and slides away.       */
/* ------------------------------------------------------------------ */

export type ToastKind = 'success' | 'streak' | 'info';
type Toast = { id: number; text: string; kind: ToastKind };

let listener: ((toast: Toast) => void) | null = null;
let nextId = 1;

/** Shows a short message at the top of the screen. Safe to call from anywhere. */
export function showToast(text: string, kind: ToastKind = 'info') {
  listener?.({ id: nextId++, text, kind });
}

function ToastIcon({ kind }: { kind: ToastKind }) {
  if (kind === 'streak') return <FlameIcon size={26} />;
  const color = kind === 'success' ? colors.up : colors.brandEdge;
  return (
    <Svg width={26} height={26} viewBox="0 0 26 26">
      <Circle cx="13" cy="13" r="12" fill={color} />
      {kind === 'success' ? (
        <Path d="M7.5 13.5 L11.2 17 L18.5 9.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : (
        <Path d="M13 7 V14 M13 18 V18.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
      )}
    </Svg>
  );
}

export function ToastHost() {
  const [toast, setToast] = useState<Toast | null>(null);
  const y = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    listener = setToast;
    return () => {
      listener = null;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    y.setValue(-160);
    Animated.spring(y, { toValue: 0, friction: 7, tension: 80, useNativeDriver: true }).start();
    const hide = setTimeout(() => {
      Animated.timing(y, { toValue: -160, duration: 260, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(
        ({ finished }) => finished && setToast((current) => (current?.id === toast.id ? null : current)),
      );
    }, 2600);
    return () => clearTimeout(hide);
  }, [toast, y]);

  if (!toast) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toastWrap, { transform: [{ translateY: y }] }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.toast}>
        <ToastIcon kind={toast.kind} />
        <Text style={styles.toastText}>{toast.text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    top: (StatusBar.currentHeight ?? 0) + 8,
    left: 12,
    right: 12,
    zIndex: 100,
    elevation: 12,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    borderBottomColor: colors.edge,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  toastText: { flex: 1, fontSize: font.body, fontWeight: '800', color: colors.text },
});
