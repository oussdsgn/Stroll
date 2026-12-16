import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { C, F } from '@/constants/theme';
import type { Sport } from '@/lib/game';

import { Glass, GlassButton, type Tone } from './glass';
import { BikeIcon, RunIcon, SwimIcon, WalkIcon } from './icons';

/** Text in Plus Jakarta Sans. `w` picks the weight. */
export function T({ w = 'bold', style, ...rest }: TextProps & { w?: keyof typeof F; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: F[w], color: C.ink }, style]} />;
}

/** A glass card. */
export function Card({ children, style, tone = 'light' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) {
  return (
    <Glass tone={tone} radius={26} style={[s.card, style]}>
      {children}
    </Glass>
  );
}

/** Progress bar that eases to its value. */
export function Bar({ pct, color = C.purple, track = C.line, height = 8, style }: { pct: number; color?: string; track?: string; height?: number; style?: StyleProp<ViewStyle> }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withTiming(Math.max(0, Math.min(100, pct)), { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [pct, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.get()}%` }));
  return (
    <View style={[{ height, borderRadius: 99, backgroundColor: track, overflow: 'hidden', marginTop: 6 }, style]}>
      <Animated.View style={[{ height: '100%', borderRadius: 99, backgroundColor: color }, fill]} />
    </View>
  );
}

/** The segmented "tick" progress bar from the references. */
export function TickBar({ pct, n = 25, height = 28, color = C.purple, tip = C.lime, track = C.line2 }: { pct: number; n?: number; height?: number; color?: string; tip?: string; track?: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * n);
  return (
    <View style={{ flexDirection: 'row', gap: 3, height }} accessibilityLabel={`${Math.round(pct)} percent`}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flex: 1, borderRadius: 4, backgroundColor: i < filled - 1 ? color : i === filled - 1 ? tip : track }} />
      ))}
    </View>
  );
}

export function Pill({ label, bg, color, style }: { label: string; bg: string; color: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' }, style]}>
      <T w="heavy" style={{ color, fontSize: 12 }}>
        {label}
      </T>
    </View>
  );
}

export function IconTile({ bg, children, size = 40, radius = 14 }: { bg: string; children: ReactNode; size?: number; radius?: number }) {
  return <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** Round icon button (back, close, settings…). */
export function RoundButton({ label, onPress, children, bg, size = 44 }: { label: string; onPress: () => void; children: ReactNode; bg?: string; size?: number }) {
  if (!bg)
    return (
      <GlassButton label={label} onPress={onPress} size={size}>
        {children}
      </GlassButton>
    );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function BigButton({ label, onPress, icon, variant = 'lime', style }: { label: string; onPress: () => void; icon?: ReactNode; variant?: 'lime' | 'dark' | 'purple' | 'white'; style?: StyleProp<ViewStyle> }) {
  const bg = { lime: C.lime, dark: C.ink, purple: C.purple, white: '#fff' }[variant];
  const fg = variant === 'lime' || variant === 'white' ? C.ink : '#fff';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.btn, { backgroundColor: bg }, pressed && { transform: [{ scale: 0.98 }] }, style]}>
      {icon}
      <T w="heavy" style={{ fontSize: 16, color: fg }}>
        {label}
      </T>
    </Pressable>
  );
}

export function SectionHead({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T w="heavy" style={{ fontSize: 17 }}>
        {title}
      </T>
      {right ? (
        onRight ? (
          <Pressable accessibilityRole="button" onPress={onRight} hitSlop={10}>
            <T style={{ fontSize: 13, color: C.muted }}>{right}</T>
          </Pressable>
        ) : (
          <T style={{ fontSize: 12, color: C.muted }}>{right}</T>
        )
      ) : null}
    </View>
  );
}

export function SportIcon({ sport, size = 20, color = '#fff' }: { sport: Sport; size?: number; color?: string }) {
  if (sport === 'run') return <RunIcon size={size} color={color} />;
  if (sport === 'cycle') return <BikeIcon size={size} color={color} />;
  if (sport === 'swim') return <SwimIcon size={size} color={color} />;
  return <WalkIcon size={size} color={color} />;
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} hitSlop={8} style={[s.toggle, { backgroundColor: value ? C.purple : 'rgba(23,23,43,0.16)' }]}>
      <View style={[s.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: { paddingHorizontal: 14, paddingVertical: 12 },
  small: { fontSize: 12, color: C.muted, fontFamily: F.bold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: { height: 56, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  toggle: { width: 46, height: 28, borderRadius: 99, padding: 3, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
});
