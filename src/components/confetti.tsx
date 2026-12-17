import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { R } from '@/constants/theme';

const COLORS = ['#2FA84F', '#B8E86B', '#FF7A45', '#F5A524', '#2F8CF0', '#F2546B'];
/** Stable pseudo-random number in [0, 1) for piece i, channel k (keeps render pure). */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

function Piece({ i, w, h }: { i: number; w: number; h: number }) {
  const p = {
    x0: w / 2 + (rand(i, 1) - 0.5) * 60,
    dx: (rand(i, 2) - 0.5) * w * 1.1,
    up: 120 + rand(i, 3) * 180,
    spin: (rand(i, 4) - 0.5) * 1080,
    size: 6 + rand(i, 5) * 6,
    color: COLORS[i % COLORS.length],
    delay: rand(i, 6) * 150,
  };
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(p.delay, withTiming(1, { duration: 1900, easing: Easing.out(Easing.quad) })));
  }, [t, p.delay]);
  const style = useAnimatedStyle(() => {
    const v = t.get();
    // Up, then gravity pulls it down past the starting line.
    const y = h * 0.3 - p.up * 4 * v * (1 - v) + h * 0.55 * v * v;
    return { opacity: v < 0.85 ? 1 : (1 - v) / 0.15, transform: [{ translateX: p.x0 + p.dx * v }, { translateY: y }, { rotate: `${p.spin * v}deg` }] };
  });
  return <Animated.View style={[styles.piece, { width: p.size, height: p.size / 2, backgroundColor: p.color }, style]} />;
}

/** A one-shot burst of confetti over the whole screen. */
export function Confetti({ count = 70 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  if (still) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => (
        <Piece key={i} i={i} w={width} h={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ piece: { position: 'absolute', left: 0, top: 0, borderRadius: R.xs } });
