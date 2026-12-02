import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { Starburst } from './VectorMotion';

export type Mood = 'hello' | 'up' | 'down' | 'calm' | 'cheer';

/**
 * "Ponnu", the app's gold-coin mascot. It bobs gently, blinks, and pops with a
 * new expression whenever its mood changes.
 */
export function Mascot({ mood, size = 96 }: { mood: Mood; size?: number }) {
  const bob = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);

  useEffect(() => {
    let closeTimer: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setBlink(true);
      closeTimer = setTimeout(() => setBlink(false), 140);
    }, 3400);
    return () => {
      clearInterval(timer);
      clearTimeout(closeTimer);
    };
  }, []);

  useEffect(() => {
    pop.setValue(0.8);
    Animated.spring(pop, { toValue: 1, friction: 3.5, tension: 120, useNativeDriver: true }).start();
  }, [mood, pop]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
  const happy = mood === 'up' || mood === 'cheer' || mood === 'hello';

  const glow = mood === 'up' || mood === 'cheer';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    {glow && <Starburst key={mood} size={size * 1.5} />}
    <Animated.View
      style={{ transform: [{ translateY }, { scale: pop }] }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {/* Coin body with a darker rim and an inner ring */}
        <Circle cx="50" cy="52" r="42" fill="#C08C00" />
        <Circle cx="50" cy="48" r="42" fill="#F4B90B" />
        <Circle cx="50" cy="48" r="34" fill="none" stroke="#FFD95A" strokeWidth="3" />
        <Path d="M24 30 Q34 16 50 14" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" fill="none" />

        {/* Cheeks */}
        <Ellipse cx="30" cy="56" rx="6" ry="4" fill="#FF8A65" opacity="0.45" />
        <Ellipse cx="70" cy="56" rx="6" ry="4" fill="#FF8A65" opacity="0.45" />

        {/* Raised eyebrows (inner ends up) for a surprised look on a price drop */}
        {mood === 'down' && (
          <G stroke="#5A3D00" strokeWidth="3" strokeLinecap="round">
            <Path d="M32 36 L42 31" />
            <Path d="M68 36 L58 31" />
          </G>
        )}

        {/* Eyes */}
        {blink ? (
          <G stroke="#3A2800" strokeWidth="3.5" strokeLinecap="round">
            <Path d="M33 45 L43 45" />
            <Path d="M57 45 L67 45" />
          </G>
        ) : happy && mood !== 'hello' ? (
          <G stroke="#3A2800" strokeWidth="4" strokeLinecap="round" fill="none">
            <Path d="M32 47 Q38 39 44 47" />
            <Path d="M56 47 Q62 39 68 47" />
          </G>
        ) : (
          <G>
            <Ellipse cx="38" cy="45" rx="5.5" ry={mood === 'down' ? 7.5 : 6.5} fill="#3A2800" />
            <Ellipse cx="62" cy="45" rx="5.5" ry={mood === 'down' ? 7.5 : 6.5} fill="#3A2800" />
            <Circle cx="40" cy="42" r="2" fill="#FFFFFF" />
            <Circle cx="64" cy="42" r="2" fill="#FFFFFF" />
          </G>
        )}

        {/* Mouth */}
        {mood === 'down' ? (
          <Ellipse cx="50" cy="64" rx="6" ry="7" fill="#7A2E00" />
        ) : mood === 'calm' ? (
          <Path d="M42 62 Q50 67 58 62" stroke="#5A3D00" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        ) : (
          <Path d="M37 59 Q50 76 63 59 Z" fill="#7A2E00" stroke="#5A3D00" strokeWidth="2" strokeLinejoin="round" />
        )}

        {/* Sparkles when the price goes up or after a finished bill */}
        {(mood === 'up' || mood === 'cheer') && (
          <G fill="#FFC928">
            <Path d="M88 14 L91 21 L98 24 L91 27 L88 34 L85 27 L78 24 L85 21 Z" />
            <Path d="M12 70 L14 75 L19 77 L14 79 L12 84 L10 79 L5 77 L10 75 Z" />
          </G>
        )}
      </Svg>
    </Animated.View>
    </View>
  );
}
