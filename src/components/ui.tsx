import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { Pressable } from '@/components/press';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { C, F, R, TYPE } from '@/constants/theme';
import type { Sport } from '@/lib/game';

import { Glass, type Tone } from './glass';
import { BikeIcon, RunIcon, SwimIcon, WalkIcon } from './icons';
import { usePending, type PressHandler } from './use-pending';

/** Text in Plus Jakarta Sans. `w` picks the weight, `size` a role from TYPE (a fontSize in `style` still wins). */
export function T({ w = 'bold', size, style, ...rest }: TextProps & { w?: keyof typeof F; size?: keyof typeof TYPE; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: F[w], color: C.ink }, size && { fontSize: TYPE[size] }, style]} />;
}

/** A glass card. */
export function Card({ children, style, tone = 'light' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: Tone }) {
  return (
    <Glass tone={tone} radius={R.lg} style={[s.card, style]}>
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
    <View style={[{ height, borderRadius: R.pill, backgroundColor: track, overflow: 'hidden', marginTop: 6 }, style]}>
      <Animated.View style={[{ height: '100%', borderRadius: R.pill, backgroundColor: color }, fill]} />
    </View>
  );
}

/** The segmented "tick" progress bar from the references. */
export function TickBar({ pct, n = 25, height = 28, color = C.purple, tip = C.lime, track = C.line2 }: { pct: number; n?: number; height?: number; color?: string; tip?: string; track?: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, pct)) / 100) * n);
  return (
    <View style={{ flexDirection: 'row', gap: 4, height }} accessibilityLabel={`${Math.round(pct)} percent`}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flex: 1, borderRadius: R.xs, backgroundColor: i < filled - 1 ? color : i === filled - 1 ? tip : track }} />
      ))}
    </View>
  );
}

export function Pill({ label, bg, color, style }: { label: string; bg: string; color: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: bg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }, style]}>
      <T w="heavy" style={{ color, fontSize: TYPE.label }}>
        {label}
      </T>
    </View>
  );
}

export function IconTile({ bg, children, size = 40, radius = 14 }: { bg: string; children: ReactNode; size?: number; radius?: number }) {
  return <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/**
 * The main call to action. `disabled` dims it and ignores presses; `loading` (or a Promise returned
 * from `onPress`) swaps the icon for a spinner and the label for `loadingLabel`, and ignores presses.
 */
export function BigButton({ label, onPress, icon, variant = 'lime', style, disabled = false, loading = false, loadingLabel }: { label: string; onPress: PressHandler; icon?: ReactNode; variant?: 'lime' | 'dark' | 'purple' | 'white'; style?: StyleProp<ViewStyle>; disabled?: boolean; loading?: boolean; loadingLabel?: string }) {
  const [busy, press] = usePending(onPress, loading);
  const bg = { lime: C.lime, dark: C.ink, purple: C.purpleDeep, white: C.white }[variant];
  const fg = variant === 'lime' || variant === 'white' ? C.ink : C.white;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={press}
      style={({ pressed }) => [s.btn, { backgroundColor: bg }, disabled && s.dim, pressed && { transform: [{ scale: 0.98 }] }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : icon}
      <T w="heavy" style={{ fontSize: TYPE.heading, color: fg }}>
        {busy && loadingLabel ? loadingLabel : label}
      </T>
    </Pressable>
  );
}

export function SectionHead({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T w="heavy" style={{ fontSize: TYPE.heading }}>
        {title}
      </T>
      {right ? (
        onRight ? (
          <Pressable accessibilityRole="button" onPress={onRight} hitSlop={10}>
            <T style={{ fontSize: TYPE.body, color: C.muted }}>{right}</T>
          </Pressable>
        ) : (
          <T style={{ fontSize: TYPE.label, color: C.muted }}>{right}</T>
        )
      ) : null}
    </View>
  );
}

export function SportIcon({ sport, size = 20, color = C.white }: { sport: Sport; size?: number; color?: string }) {
  if (sport === 'run') return <RunIcon size={size} color={color} />;
  if (sport === 'cycle') return <BikeIcon size={size} color={color} />;
  if (sport === 'swim') return <SwimIcon size={size} color={color} />;
  return <WalkIcon size={size} color={color} />;
}

/** An on/off switch. `disabled` dims it and ignores presses, keeping its value visible. */
export function Toggle({ value, onChange, label, disabled = false }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      hitSlop={8}
      style={[s.toggle, { backgroundColor: value ? C.purple : 'rgba(23,23,43,0.16)' }, disabled && s.dim]}>
      <View style={[s.knob, { alignSelf: value ? 'flex-end' : 'flex-start' }]} />
    </Pressable>
  );
}

export const s = StyleSheet.create({
  dim: { opacity: 0.4 },
  card: { paddingHorizontal: 14, paddingVertical: 12 },
  small: { fontSize: TYPE.label, color: C.muted, fontFamily: F.bold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: { height: 56, borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  toggle: { width: 46, height: 28, borderRadius: R.pill, padding: 4, justifyContent: 'center' },
  knob: { width: 22, height: 22, borderRadius: R.pill, backgroundColor: C.white },
});
