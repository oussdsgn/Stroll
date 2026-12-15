import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';

import { C, F, shadow } from '@/constants/theme';

/** Text in the app's body face. Pass `display` for the rounded heading face. */
export function T({ display, style, ...rest }: TextProps & { display?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[{ fontFamily: display ? F.display : F.body, color: C.ink }, style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** Progress bar that eases to its value. */
export function Bar({ pct, color = C.green, track = C.line, height = 9 }: { pct: number; color?: string; track?: string; height?: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withTiming(Math.max(0, Math.min(100, pct)), { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [pct, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.get()}%` }));
  return (
    <View style={{ height, borderRadius: 99, backgroundColor: track, overflow: 'hidden', marginTop: 7 }}>
      <Animated.View style={[{ height: '100%', borderRadius: 99, backgroundColor: color }, fill]} />
    </View>
  );
}

export function Pill({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 }}>
      <T style={{ color, fontFamily: F.bodyBlack, fontSize: 12 }}>{label}</T>
    </View>
  );
}

export function IconTile({ bg, children, size = 42 }: { bg: string; children: ReactNode; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
}

/** The chunky green call-to-action button from the mockups. */
export function BigButton({ label, onPress, icon, ghost }: { label: string; onPress: () => void; icon?: ReactNode; ghost?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.btn, ghost && s.btnGhost, pressed && { transform: [{ translateY: 3 }] }]}>
      <T display style={{ fontSize: 20, color: ghost ? C.ink : '#fff' }}>
        {label}
      </T>
      {icon}
    </Pressable>
  );
}

export function SectionHead({ title, right }: { title: string; right?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 6, marginTop: 6 }}>
      <T display style={{ fontSize: 20 }}>
        {title}
      </T>
      {right ? <T style={s.small}>{right}</T> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, ...shadow },
  small: { fontSize: 12, color: C.muted, fontFamily: F.body },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: {
    height: 58,
    borderRadius: 999,
    backgroundColor: C.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: C.deep,
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    borderBottomWidth: 0,
  },
  btnGhost: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#CFE3C3', shadowOpacity: 0, elevation: 0 },
});
