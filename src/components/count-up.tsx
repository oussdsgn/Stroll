import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import type { StyleProp, TextStyle } from 'react-native';

import type { F } from '@/constants/theme';

import { T } from './ui';

/** A number that rolls up to its value when it first appears or changes. */
export function CountUp({ value, format, style, w = 'heavy', ms = 900 }: { value: number; format: (n: number) => string; style?: StyleProp<TextStyle>; w?: keyof typeof F; ms?: number }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (still) {
      from.current = value;
      return;
    }
    const start = Date.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(a + (value - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, still]);
  return (
    <T w={w} style={style}>
      {format(still ? value : shown)}
    </T>
  );
}
