import { Image } from 'expo-image';
import LottieView from 'lottie-react-native';
import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import Svg, { Path } from 'react-native-svg';

import { Character, characterWidth } from '@/components/character';
import { C, R } from '@/constants/theme';
import type { Sport } from '@/lib/game';

const ART = {
  park: require('@/assets/images/stroll/autumn-park.jpg'),
};
// One character for walking, running and cycling (LottieFiles animations, recoloured purple and lime;
// the cycling one is built from the same character's run), plus a dog that trots along.
const LOTTIE = {
  walk: require('@/assets/lottie/walk.json'),
  run: require('@/assets/lottie/run.json'),
  cycle: require('@/assets/lottie/cycle.json'),
  dog: require('@/assets/lottie/dog.json'),
};
const PARK_RATIO = 1323 / 900; // the autumn park strip's width to height; it repeats seamlessly

/**
 * Where each animation sits, in units of the stage's "scale" (its height, or 3/4 of its width on a
 * tall stage): size of its square canvas, how far its centre is from the stage's centre, and how
 * far down its canvas the feet or wheels are, so they land on the park path. `scroll` is the
 * scenery speed in scale units per second.
 */
const PLACE: Record<'walk' | 'run' | 'cycle', { size: number; dx: number; feet: number; scroll: number }> = {
  walk: { size: 0.78, dx: -0.144, feet: 0.87, scroll: 0.17 },
  run: { size: 0.82, dx: -0.04, feet: 0.87, scroll: 0.48 },
  cycle: { size: 1.048, dx: -0.088, feet: 0.88, scroll: 0.64 },
};
const DOG = { size: 0.472, feet: 0.68, left: { walk: -0.66, run: -0.74 } };
const GROUND = 0.86; // the park's paved path, as a share of the stage height
const FAST = 1.45;
const WATER = 0.5; // swimming: the pool's surface, as a share of the stage height

/**
 * The live-workout stage. While moving, the character plays its loop and the park scrolls past,
 * both faster at a fast pace; resting pauses them and the character breathes. Swimming plays the
 * same character's front-crawl loop at the surface of a pool, with lane ropes and the water moving past.
 */
export function SportScene({ sport, height, resting: restingProp, fast = false, radius = 32, night = false, dog = true }: { sport: Sport; height: number; resting: boolean; fast?: boolean; radius?: number; night?: boolean; dog?: boolean }) {
  const { width } = useWindowDimensions();
  const still = useReducedMotion(); // Reduce Motion: hold the scene as if resting
  const resting = restingProp || still;
  const tileW = height * PARK_RATIO;
  const swim = sport === 'swim';
  const speed = fast ? FAST : 1;
  const u = Math.min(height, width * 0.76);
  const groundY = height * GROUND;
  const pxPerSec = swim ? 40 : u * PLACE[sport].scroll;
  const loopW = swim ? 240 : tileW;

  const scrollX = useSharedValue(0);
  const breath = useSharedValue(0);
  const bob = useSharedValue(0);
  const main = useRef<LottieView>(null);
  const buddy = useRef<LottieView>(null);

  useEffect(() => {
    if (resting) {
      cancelAnimation(scrollX);
      main.current?.pause();
      buddy.current?.pause();
      breath.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.sin) }), -1, true));
    } else {
      cancelAnimation(breath);
      breath.set(withTiming(0, { duration: 250 }));
      main.current?.resume();
      buddy.current?.resume();
      const start = loopW ? scrollX.get() % loopW : 0;
      scrollX.set(start);
      scrollX.set(withRepeat(withTiming(start - loopW, { duration: (loopW / (pxPerSec * speed)) * 1000, easing: Easing.linear }), -1, false));
    }
  }, [resting, speed, pxPerSec, loopW, scrollX, breath]);

  useEffect(() => {
    if (!swim || still) return;
    bob.set(withRepeat(withTiming(1, { duration: fast ? 650 : 900, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(bob);
  }, [swim, still, fast, bob]);

  const scrollStyle = useAnimatedStyle(() => ({ transform: [{ translateX: scrollX.get() }] }));
  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + 0.012 * breath.get() }, { scaleY: 1 + 0.025 * breath.get() }] }));
  const bobH = height * 0.06;
  const swimStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -bobH * bob.get() + bobH / 2 }] }));
  // Swimming: the waterline sits halfway down; the swimmer is sized to the stage's width.
  const waterY = height * WATER;
  const swimH = Math.min(width * 0.27, height * 0.35);
  const swimW = characterWidth('swim', swimH);
  const wavePath = Array.from({ length: Math.ceil((width + loopW) / 10) + 1 }, (_, i) => `${i ? 'L' : 'M'}${i * 10},${(8 + 4 * Math.sin((i * 10 * 2 * Math.PI) / 60)).toFixed(1)}`).join(' ');

  return (
    <View style={[st.stage, { height, borderRadius: radius }, swim && { backgroundColor: '#CFF0FB' }]}>
      {swim ? <View style={[st.pool, { top: waterY }]} /> : null}
      {swim ? (
        <Animated.View style={[st.lanes, scrollStyle]}>
          {[0.14, 0.3].map((y) => (
            <View key={y} style={[st.lane, { top: height * y }]}>
              {Array.from({ length: 40 }, (_, i) => (
                <View key={i} style={[st.buoy, { backgroundColor: i % 4 === 0 ? '#F0568B' : C.white }]} />
              ))}
            </View>
          ))}
        </Animated.View>
      ) : (
        <Animated.View style={[st.park, { width: tileW * 2, height }, scrollStyle]}>
          <Image source={ART.park} style={{ width: tileW, height }} contentFit="cover" />
          <Image source={ART.park} style={{ width: tileW, height }} contentFit="cover" />
        </Animated.View>
      )}

      {night ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(36,26,104,0.5)' }]} />
          <View style={[st.moon, { top: height * 0.2, width: height * 0.09, height: height * 0.09, borderRadius: height * 0.045 }]} />
        </View>
      ) : null}

      {swim ? (
        <>
          <Animated.View pointerEvents="none" style={[st.center, { top: waterY - swimH * 0.623, marginLeft: -swimW * 0.5 }, swimStyle]}>
            <Character kind="swim" height={swimH} play={!resting} speed={speed} />
          </Animated.View>
          {/* the water in front of him, so his body sits in it, and its moving surface */}
          <View pointerEvents="none" style={[st.front, { top: waterY + 6 }]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: waterY - 8, width: width + loopW, height: 16 }, scrollStyle]}>
            <Svg width={width + loopW} height={16}>
              <Path d={wavePath} stroke={C.white} strokeWidth={3} fill="none" />
            </Svg>
          </Animated.View>
        </>
      ) : (
        <>
          {dog && sport !== 'cycle' ? (
            <View pointerEvents="none" style={[st.center, { top: groundY - u * DOG.size * DOG.feet, width: u * DOG.size, height: u * DOG.size, marginLeft: u * DOG.left[sport] }]}>
              <LottieView ref={buddy} source={LOTTIE.dog} autoPlay={!resting} loop speed={(sport === 'walk' ? 0.7 : 1) * speed} style={StyleSheet.absoluteFill} />
            </View>
          ) : null}
          <Animated.View
            pointerEvents="none"
            style={[
              st.center,
              { top: groundY - u * PLACE[sport].size * PLACE[sport].feet, width: u * PLACE[sport].size, height: u * PLACE[sport].size, marginLeft: u * (PLACE[sport].dx - PLACE[sport].size / 2), transformOrigin: '50% 80%' },
              breathStyle,
            ]}>
            <LottieView ref={main} source={LOTTIE[sport]} autoPlay={!resting} loop speed={speed} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  stage: { overflow: 'hidden', backgroundColor: '#DCD6FF' },
  moon: { position: 'absolute', right: '14%', backgroundColor: '#FFF6D8', shadowColor: '#FFF0C8', shadowOpacity: 0.8, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  park: { position: 'absolute', left: 0, top: 0, flexDirection: 'row' },
  lanes: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 2400 },
  pool: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#5DBDE9' },
  front: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(124,207,242,0.45)' },
  lane: { position: 'absolute', left: 0, height: 6, flexDirection: 'row', gap: 6 },
  buoy: { width: 54, height: 6, borderRadius: R.xs },
  center: { position: 'absolute', left: '50%' },
});
