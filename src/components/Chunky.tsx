import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { play, type SoundName } from '../sound';
import { colors, EDGE, radius } from '../theme';

type Palette = { face: string; edge: string; border: string };

export const palettes = {
  plain: { face: colors.card, edge: colors.edge, border: colors.border },
  gold: { face: colors.brand, edge: colors.brandEdge, border: colors.brandEdge },
  soft: { face: colors.goldSoft, edge: colors.brandEdge, border: '#F3D98A' },
  up: { face: colors.upSoft, edge: colors.upEdge, border: colors.upEdge },
  down: { face: colors.downSoft, edge: colors.downEdge, border: colors.downEdge },
} satisfies Record<string, Palette>;

type Props = {
  children: ReactNode;
  palette?: Palette;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  sound?: SoundName | null;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'tab' | 'switch';
  accessibilityState?: { selected?: boolean; checked?: boolean };
};

/**
 * A card or button with a thick darker edge underneath. When pressed it sinks into
 * the edge, so the total height never changes and nothing below it jumps.
 */
export function Chunky({
  children,
  palette = palettes.plain,
  style,
  onPress,
  sound = 'tap',
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
}: Props) {
  const box = [
    styles.box,
    { backgroundColor: palette.face, borderColor: palette.border, borderBottomColor: palette.edge },
    style,
  ];

  if (!onPress) return <View style={box}>{children}</View>;

  return (
    <Pressable
      onPress={() => {
        if (sound) play(sound);
        onPress();
      }}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      style={({ pressed }) => [box, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 2,
    borderBottomWidth: EDGE,
    borderRadius: radius.card,
  },
  pressed: {
    borderBottomWidth: 2,
    marginTop: EDGE - 2,
  },
});
