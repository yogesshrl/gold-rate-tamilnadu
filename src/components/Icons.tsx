import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

type IconProps = { color: string; size?: number };

/** Stacked coins */
export function RatesIcon({ color, size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Ellipse cx="16" cy="24" rx="11" ry="4.5" fill={color} opacity="0.55" />
      <Ellipse cx="16" cy="18" rx="11" ry="4.5" fill={color} opacity="0.8" />
      <Ellipse cx="16" cy="12" rx="11" ry="4.5" fill={color} />
      <Path d="M11 11.5 Q16 9 21 11.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Calculator */
export function CalculatorIcon({ color, size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect x="6" y="3" width="20" height="26" rx="5" fill={color} />
      <Rect x="9.5" y="6.5" width="13" height="6" rx="2" fill="#FFFFFF" />
      {[0, 1, 2].map((row) =>
        [0, 1, 2].map((col) => (
          <Circle key={`${row}-${col}`} cx={11 + col * 5} cy={17 + row * 4.2} r="1.6" fill="#FFFFFF" />
        )),
      )}
    </Svg>
  );
}

/** Rising bar chart */
export function HistoryIcon({ color, size = 28 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect x="4" y="18" width="6" height="10" rx="2" fill={color} opacity="0.6" />
      <Rect x="13" y="12" width="6" height="16" rx="2" fill={color} opacity="0.8" />
      <Rect x="22" y="6" width="6" height="22" rx="2" fill={color} />
    </Svg>
  );
}

/** Flame for the daily streak */
export function FlameIcon({ size = 22, lit = true }: { size?: number; lit?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2 C13 6 18 8 18 14 A6 6 0 0 1 6 14 C6 10.5 8 9 9 7 C9.5 9 10.5 10 11.5 10 C11 7 11 4.5 12 2 Z"
        fill={lit ? '#FF7A1A' : '#CFC4AE'}
      />
      <Path
        d="M12 11 C13 13 15 14 15 16.5 A3 3 0 0 1 9 16.5 C9 14.8 10.5 14 12 11 Z"
        fill={lit ? '#FFD23F' : '#E6DDCB'}
      />
    </Svg>
  );
}

/** Speaker, with sound waves or a cross when muted */
export function SpeakerIcon({ color, muted, size = 24 }: IconProps & { muted: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" fill={color} />
      {muted ? (
        <Path d="M16 9 L21 14 M21 9 L16 14" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <Path
          d="M16 9 Q18 12 16 15 M18.5 6.5 Q22.5 12 18.5 17.5"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </Svg>
  );
}
