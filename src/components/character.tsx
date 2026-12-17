import { Image } from 'expo-image';
import LottieView from 'lottie-react-native';
import { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import type { Sport } from '@/lib/game';

export const CHARACTER_LOTTIE = {
  walk: require('@/assets/lottie/walk.json'),
  run: require('@/assets/lottie/run.json'),
  cycle: require('@/assets/lottie/cycle.json'),
  dog: require('@/assets/lottie/dog.json'),
};
// Front crawl: four frames of the same character (drawn with Recraft from his poses), lined up on his
// body and played as a loop. Each frame is 725×277; the water is left out so the scene shows its own.
const SWIM_FRAMES = [
  require('@/assets/images/stroll/swim-0.webp'),
  require('@/assets/images/stroll/swim-1.webp'),
  require('@/assets/images/stroll/swim-2.webp'),
  require('@/assets/images/stroll/swim-3.webp'),
];
const SWIM_RATIO = 725 / 277;
/** The swimmer within his frame (shares of the frame), and where the waterline crosses him. */
export const SWIM_BOX = { top: 0.17, bottom: 0.924, left: 0.099, right: 0.924, water: 0.64 };
const SWIM_MS = 220; // one frame; a stroke cycle is four

/**
 * Where the figure sits inside each animation's square canvas (shares of the canvas, measured over
 * the whole loop): top of the head, feet or wheels, and its left and right edges.
 */
const BOX: Record<'walk' | 'run' | 'cycle' | 'dog', { top: number; bottom: number; left: number; right: number }> = {
  walk: { top: 0.1, bottom: 0.9, left: 0.25, right: 0.764 },
  run: { top: 0.06, bottom: 0.9, left: 0.164, right: 0.876 },
  cycle: { top: 0.38, bottom: 0.904, left: 0.234, right: 0.78 },
  dog: { top: 0.262, bottom: 0.784, left: 0.162, right: 0.854 },
};

/** Width of the box `Character` takes up for a figure of the given height. */
export function characterWidth(kind: Sport | 'dog', height: number) {
  if (kind === 'swim') return (height / (SWIM_BOX.bottom - SWIM_BOX.top)) * SWIM_RATIO * (SWIM_BOX.right - SWIM_BOX.left);
  const b = BOX[kind];
  return (height / (b.bottom - b.top)) * (b.right - b.left);
}

/**
 * Stroll's character (the purple and lime Groovy walker) doing a sport, sized so the figure itself is
 * `height` tall from head to feet and sits on the bottom of its box. `play={false}` holds one pose.
 */
export function Character({ kind, height, play: playProp = true, speed = 1, style }: { kind: Sport | 'dog'; height: number; play?: boolean; speed?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const play = playProp && !still;
  const width = characterWidth(kind, height);
  if (kind === 'swim') return <Swimmer height={height} width={width} play={play} speed={speed} style={style} />;
  const b = BOX[kind];
  const canvas = height / (b.bottom - b.top);
  return (
    <View pointerEvents="none" style={[{ width, height, overflow: 'visible' }, style]}>
      <View style={{ position: 'absolute', width: canvas, height: canvas, top: -b.top * canvas, left: -b.left * canvas }}>
        <LottieView source={CHARACTER_LOTTIE[kind]} autoPlay={play} loop speed={speed} progress={play ? undefined : 0.3} style={{ width: canvas, height: canvas }} />
      </View>
    </View>
  );
}

/** The character's head and shoulders, for round profile pictures `size` across. */
export function CharacterAvatar({ size }: { size: number }) {
  // In the walk loop at one third of the way through, the head spans x 0.41–0.51, y 0.14–0.23 of the canvas.
  const canvas = size * 5.2;
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', width: canvas, height: canvas, left: size / 2 - 0.46 * canvas, top: size * 0.47 - 0.19 * canvas }}>
        <LottieView source={CHARACTER_LOTTIE.walk} autoPlay={false} loop={false} progress={0.333} style={{ width: canvas, height: canvas }} />
      </View>
    </View>
  );
}

const CARD_PARK = require('@/assets/images/stroll/autumn-park.jpg');
const CARD_LAKE = require('@/assets/images/stroll/lake.jpg');

/**
 * A card's scenery: the autumn park (or the lake, for swimming) washed with the card's own colour,
 * filling the card behind its text and character. Feet go about 13% up from the card's bottom.
 */
export function CardScene({ tint, swim = false, shift = 0.3 }: { tint: string; swim?: boolean; shift?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      <Image source={swim ? CARD_LAKE : CARD_PARK} contentFit="cover" contentPosition={{ left: `${Math.round(shift * 100)}%`, top: '50%' }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: tint, opacity: 0.58 }} />
    </View>
  );
}

/** The four swim frames stacked, showing one at a time; all stay loaded so the loop never flickers. */
function Swimmer({ height, width, play, speed, style }: { height: number; width: number; play: boolean; speed: number; style?: StyleProp<ViewStyle> }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => setFrame((f) => (f + 1) % SWIM_FRAMES.length), SWIM_MS / speed);
    return () => clearInterval(id);
  }, [play, speed]);
  const fh = height / (SWIM_BOX.bottom - SWIM_BOX.top);
  const fw = fh * SWIM_RATIO;
  return (
    <View pointerEvents="none" style={[{ width, height, overflow: 'visible' }, style]}>
      {SWIM_FRAMES.map((src, i) => (
        <Image
          key={i}
          source={src}
          contentFit="contain"
          style={{ position: 'absolute', width: fw, height: fh, top: -SWIM_BOX.top * fh, left: -SWIM_BOX.left * fw, opacity: i === (play ? frame : 0) ? 1 : 0 }}
        />
      ))}
    </View>
  );
}
