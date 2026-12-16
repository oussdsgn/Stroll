import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { C } from '@/constants/theme';

type P = { size?: number; color?: string };

export const StepsIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Ellipse cx={8} cy={7} rx={3} ry={4.5} fill={color} />
    <Ellipse cx={16} cy={12} rx={3} ry={4.5} fill={color} />
    <Circle cx={8} cy={14} r={1.8} fill={color} />
    <Circle cx={16} cy={19} r={1.8} fill={color} />
  </Svg>
);

export const FlameIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      fill={color}
      d="M12 22c-4.4 0-7.5-3-7.5-7.2 0-4.3 4.3-6.6 4.3-10.8 3.2 2.1 4.3 4.3 4.3 6.4 1-1 2.1-2.1 2.1-4.2 2.2 2.1 4.3 5.3 4.3 8.6 0 4.2-3.1 7.2-7.5 7.2z"
    />
  </Svg>
);

const stroke = (color: string, w = 2.4) => ({
  fill: 'none',
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const ClockIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={13} r={8} {...stroke(color)} />
    <Path d="M12 9v4l2.5 2M9 2h6" {...stroke(color)} />
  </Svg>
);
export const FlagIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 21V4M5 4h12l-2 4 2 4H5" {...stroke(color)} />
  </Svg>
);
export const PinIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" {...stroke(color)} />
    <Circle cx={12} cy={10} r={2.5} {...stroke(color)} />
  </Svg>
);
export const MountainIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 20l6-12 4 7 3-4 5 9z" {...stroke(color)} />
  </Svg>
);
export const StarIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M12 2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 16.8 6.1 20.1l1.3-6.6L2.5 8.9l6.6-.8z" />
  </Svg>
);
export const MedalIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={9} r={6} {...stroke(color)} />
    <Path d="M8.5 14L7 22l5-3 5 3-1.5-8" {...stroke(color)} />
  </Svg>
);
export const LockIcon = ({ size = 20, color = '#7D8C80' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={5} y={11} width={14} height={10} rx={2} {...stroke(color)} />
    <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...stroke(color)} />
  </Svg>
);
export const HomeIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" {...stroke(color, 2.3)} />
  </Svg>
);
export const TrophyIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" {...stroke(color, 2.3)} />
    <Path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" {...stroke(color, 2.3)} />
  </Svg>
);
export const ChartIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 20V12M12 20V5M18 20v-5" {...stroke(color, 2.3)} />
  </Svg>
);
export const UserIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={8} r={4} {...stroke(color, 2.3)} />
    <Path d="M4 21a8 8 0 0 1 16 0" {...stroke(color, 2.3)} />
  </Svg>
);
export const PlayIcon = ({ size = 18, color = '#18301F' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M7 4v16l13-8z" />
  </Svg>
);
export const PauseIcon = ({ size = 28, color = '#133D22' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={6} y={5} width={4} height={14} rx={1.5} fill={color} />
    <Rect x={14} y={5} width={4} height={14} rx={1.5} fill={color} />
  </Svg>
);
export const StopIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={6} y={6} width={12} height={12} rx={2.5} fill={color} />
  </Svg>
);
export const FastIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M3 6v12l8-6zM12 6v12l8-6z" />
  </Svg>
);
export const ChevronDownIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 9l6 6 6-6" {...stroke(color, 2.6)} />
  </Svg>
);
export const ArrowIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 12h14M13 6l6 6-6 6" {...stroke(color, 2.8)} />
  </Svg>
);

export const BoltIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M13 3L4 14h7l-1 7 9-11h-7z" {...stroke(color)} />
  </Svg>
);
export const RunIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={14} cy={4} r={2} {...stroke(color)} />
    <Path d="M8 21l3-6 3 3v3M6 12l3-4 4 1 3 3 3 1" {...stroke(color)} />
  </Svg>
);
export const WalkIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={13} cy={4} r={2} {...stroke(color)} />
    <Path d="M9 21l2-6 3 3v3M7 12l3-4 4 1 3 3" {...stroke(color)} />
  </Svg>
);
export const BikeIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={6} cy={16} r={4} {...stroke(color)} />
    <Circle cx={18} cy={16} r={4} {...stroke(color)} />
    <Path d="M6 16l4-8h5l3 8M10 8l2 8h-6M14 5h2" {...stroke(color)} />
  </Svg>
);
export const SwimIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={17} cy={7} r={2} {...stroke(color)} />
    <Path d="M3 18c2 0 2-1.5 4.5-1.5S9.5 18 12 18s2.5-1.5 4.5-1.5S19 18 21 18M5 13l5-4 3 3 3-2" {...stroke(color)} />
  </Svg>
);
export const HeartIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path fill={color} d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" />
  </Svg>
);
export const BellIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 9a6 6 0 0 1 12 0c0 6 3 7 3 7H3s3-1 3-7M10 20a2 2 0 0 0 4 0" {...stroke(color, 2.2)} />
  </Svg>
);
export const CalendarIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={3} y={5} width={18} height={16} rx={3} {...stroke(color, 2.2)} />
    <Path d="M3 10h18M8 3v4M16 3v4" {...stroke(color, 2.2)} />
  </Svg>
);
export const CloseIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 6l12 12M18 6L6 18" {...stroke(color, 2.6)} />
  </Svg>
);
export const BackIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M15 6l-6 6 6 6" {...stroke(color, 2.6)} />
  </Svg>
);
export const PlusIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" {...stroke(color, 2.8)} />
  </Svg>
);
export const CheckIcon = ({ size = 16, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 12l5 5 9-10" {...stroke(color, 3)} />
  </Svg>
);
export const ExpandIcon = ({ size = 16, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" {...stroke(color, 2.4)} />
  </Svg>
);

// Live together
export const PeopleIcon = ({ size = 22, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={9} cy={8} r={3.5} {...stroke(color, 2.3)} />
    <Path d="M2.5 20a6.5 6.5 0 0 1 13 0" {...stroke(color, 2.3)} />
    <Circle cx={17} cy={9} r={2.8} {...stroke(color, 2.3)} />
    <Path d="M16 14.2a5.5 5.5 0 0 1 6 5.8" {...stroke(color, 2.3)} />
  </Svg>
);
export const ShieldIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" {...stroke(color, 2.3)} />
    <Path d="M9 12l2 2 4-4" {...stroke(color, 2.3)} />
  </Svg>
);
export const UserPlusIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={10} cy={8} r={4} {...stroke(color, 2.3)} />
    <Path d="M3 21a7 7 0 0 1 14 0M19 8v6M16 11h6" {...stroke(color, 2.3)} />
  </Svg>
);
export const HandIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 12V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.5 15a1.6 1.6 0 0 1 2.6-1.9L7 14" {...stroke(color, 2.1)} />
  </Svg>
);
export const EyeOffIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 22 12a17 17 0 0 1-2.6 3.4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6" {...stroke(color, 2.2)} />
  </Svg>
);
export const LinkIcon = ({ size = 20, color = C.white }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" {...stroke(color, 2.3)} />
  </Svg>
);
