import Svg, { Circle, Path, Rect } from 'react-native-svg';

const INK = '#1E1B18';

/** Hand-drawn style calendar with doodles. */
export function CalendarArt({ size = 140 }: { size?: number }) {
  const cells = [0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => ({ c, r })));
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      {/* orange squiggle */}
      <Path d="M22 58 l10 -6 l-6 10 l10 -6 l-6 10 l10 -6" stroke="#F7731C" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* pink sparks */}
      <Path d="M112 22 l10 -6 M114 30 l12 -1 M110 14 l4 -8" stroke="#F29BD3" strokeWidth={3.5} strokeLinecap="round" />
      {/* rings */}
      <Rect x={44} y={22} width={12} height={20} rx={6} fill="#A6C93F" stroke={INK} strokeWidth={2.5} />
      <Rect x={88} y={22} width={12} height={20} rx={6} fill="#A6C93F" stroke={INK} strokeWidth={2.5} />
      {/* body */}
      <Rect x={30} y={34} width={86} height={84} rx={20} fill="#A6C93F" />
      <Path d="M38 54 H108" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <Rect x={40} y={60} width={66} height={46} rx={8} fill="#FFFFFF" />
      {cells.map(({ c, r }) => {
        const x = 46 + c * 15;
        const y = 66 + r * 18;
        const filled = c === 2 && r === 1;
        return (
          <Rect
            key={`${c}${r}`}
            x={x}
            y={y}
            width={10}
            height={12}
            rx={2.5}
            fill={filled ? '#A6C93F' : '#FFFFFF'}
            stroke={filled ? 'none' : INK}
            strokeWidth={2.2}
          />
        );
      })}
    </Svg>
  );
}

/** Ringing bell. */
export function BellArt({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d="M76 26 q8 6 8 16 M82 20 q12 10 10 24" stroke="#F7731C" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Path d="M24 26 q-8 6 -8 16 M18 20 q-12 10 -10 24" stroke="#F7731C" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      <Circle cx={50} cy={16} r={5} fill="#F7731C" />
      <Path d="M50 20 C30 20 28 40 28 52 C28 62 22 68 18 72 H82 C78 68 72 62 72 52 C72 40 70 20 50 20 Z" fill="#F7731C" />
      <Path d="M36 40 C38 32 42 28 46 27" stroke="#FFB57E" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Rect x={16} y={70} width={68} height={8} rx={4} fill="#E25F0B" />
      <Circle cx={50} cy={84} r={7} fill="#E25F0B" />
    </Svg>
  );
}

/** Little target illustration for "your one thing". */
export function TargetArt({ size = 90 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={46} cy={54} r={34} fill="#FFFFFF" />
      <Circle cx={46} cy={54} r={24} fill="#F7731C" />
      <Circle cx={46} cy={54} r={14} fill="#FFFFFF" />
      <Circle cx={46} cy={54} r={6} fill="#5B2A10" />
      <Path d="M46 54 L84 16" stroke="#5B2A10" strokeWidth={4} strokeLinecap="round" />
      <Path d="M76 14 L86 14 L86 24" stroke="#5B2A10" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
