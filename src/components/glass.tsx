import { BlurTargetView, BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { createContext, use, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { C, GLASS_TONES, type GlassTone } from '@/constants/theme';

import { usePending, type PressHandler } from './use-pending';

/**
 * Liquid glass. On iOS 26+ this is Apple's real Liquid Glass (expo-glass-effect). Elsewhere it is
 * frosted glass: a blur of the screen's backdrop, a light sheen and a bright rim. On Android the
 * blur needs to know what is behind it, so every screen draws its backdrop inside <GlassScreen>.
 */
export type Tone = GlassTone;

const LIQUID = Platform.OS === 'ios' && isLiquidGlassAvailable();
const OPAQUE_SHEEN: [string, string] = ['rgba(250,250,252,0.95)', 'rgba(244,243,250,0.9)'];
const TONES = GLASS_TONES;

type ViewRef = ComponentRef<typeof View>;
// Keeps the blur and sheen under the content (web paints positioned layers over plain SVG otherwise).
const BEHIND = { zIndex: -1 } as const;
const Target = createContext<RefObject<ViewRef | null> | null>(null);

/** A screen with a backdrop the glass on it refracts. `backdrop` is drawn full-screen behind `children`. */
export function GlassScreen({ backdrop, children, bg = C.haze }: { backdrop: ReactNode; children: ReactNode; bg?: string }) {
  const ref = useRef<ViewRef>(null);
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <BlurTargetView ref={ref} style={StyleSheet.absoluteFill} pointerEvents="none">
        {backdrop}
      </BlurTargetView>
      <Target value={ref}>{children}</Target>
    </View>
  );
}

export function Glass({ tone = 'light', radius = 26, style, children, interactive = false }: { tone?: Tone; radius?: number; style?: StyleProp<ViewStyle>; children?: ReactNode; interactive?: boolean }) {
  const target = use(Target);
  const t = TONES[tone];
  if (LIQUID) {
    return (
      <GlassView glassEffectStyle={tone === 'light' || tone === 'dark' ? 'clear' : 'regular'} tintColor={t.tint} colorScheme={t.scheme ?? 'light'} isInteractive={interactive} style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
        {children}
      </GlassView>
    );
  }
  // Android without a blur target (tab bar, modal sheets) has no blur at all: a light sheen alone lets the text behind read through.
  const sheen = Platform.OS === 'android' && !target && (tone === 'light' || tone === 'sheet') ? OPAQUE_SHEEN : t.sheen;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: t.rim, borderTopColor: t.top, zIndex: 0 }, style]}>
      <BlurView pointerEvents="none" intensity={tone === 'sheet' || tone === 'darkSheet' ? 60 : 40} tint={t.blur} blurTarget={target ?? undefined} blurMethod={Platform.OS === 'android' && target ? 'dimezisBlurViewSdk31Plus' : 'none'} style={[StyleSheet.absoluteFill, BEHIND]} />
      <LinearGradient pointerEvents="none" colors={sheen} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={[StyleSheet.absoluteFill, BEHIND]} />
      {children}
    </View>
  );
}

const ON_DARK: Tone[] = ['purple', 'sky', 'dark', 'darkSheet'];

/**
 * A round glass button (back, close, lock, pause…). `disabled` dims it and ignores presses; `loading`
 * (or a Promise returned from `onPress`) shows a spinner in place of the icon and ignores presses.
 */
export function GlassButton({ label, onPress, children, size = 48, tone = 'light', style, disabled = false, loading = false }: { label: string; onPress: PressHandler; children: ReactNode; size?: number; tone?: Tone; style?: StyleProp<ViewStyle>; disabled?: boolean; loading?: boolean }) {
  const [busy, press] = usePending(onPress, loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={press}
      hitSlop={4}
      style={({ pressed }) => [disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.94 }] }, style]}>
      <Glass tone={tone} radius={size / 2} interactive={!disabled} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {busy ? <ActivityIndicator color={ON_DARK.includes(tone) ? C.white : C.ink} /> : children}
      </Glass>
    </Pressable>
  );
}

const PARK = require('@/assets/images/stroll/autumn-park.jpg');

/** The park, heavily blurred: the backdrop for screens without a scene. `shift` picks which part. */
export function BlurredPark({ shift = 0.3 }: { shift?: number }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Image source={PARK} blurRadius={40} contentFit="cover" contentPosition={{ left: `${Math.round(shift * 100)}%`, top: '60%' }} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(207,199,244,0.25)' }]} />
    </View>
  );
}
