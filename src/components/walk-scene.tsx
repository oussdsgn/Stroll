import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { F } from '@/constants/theme';

const ART = {
  park: require('@/assets/images/stroll/park-loop.jpg'),
  body: require('@/assets/images/stroll/walker-body.webp'),
  legBack: require('@/assets/images/stroll/walker-leg-back.webp'),
  legFront: require('@/assets/images/stroll/walker-leg-front.webp'),
  rest: require('@/assets/images/stroll/walker-rest.webp'),
};
/** The park strip is 4× wider than tall and repeats seamlessly. */
const PARK_RATIO = 4;
/** Walker layers are 335×565; the hips sit at these points of the layer box. */
const RIG_RATIO = 565 / 335;
const HIP_BACK = '52.2% 69.6%';
const HIP_FRONT = '68.7% 69.6%';
const SWING = 26; // degrees each leg swings away from the stride pose

type Props = {
  /** Height of the scene; the width fills its parent. */
  height: number;
  resting: boolean;
  /** Seconds per step (one leg swing). */
  stepSecs?: number;
  /** Seconds for the park to scroll one full tile. */
  scrollSecs?: number;
};

/**
 * The live-walk stage: the walker steps with swinging legs and a gentle bob while the park
 * scrolls past; when resting he sits on a rock and breathes, and the park stops.
 */
export function WalkScene({ height, resting, stepSecs = 0.6, scrollSecs = 16 }: Props) {
  const tileW = height * PARK_RATIO;
  const walkerH = height * 0.74;
  const walkerW = walkerH / RIG_RATIO;

  const phase = useSharedValue(0);
  const parkX = useSharedValue(0);
  const restO = useSharedValue(resting ? 1 : 0);
  const breath = useSharedValue(0);
  const z0 = useSharedValue(0);
  const z1 = useSharedValue(0);
  const z2 = useSharedValue(0);

  useEffect(() => {
    restO.set(withTiming(resting ? 1 : 0, { duration: 350 }));
    const zs = [z0, z1, z2];
    if (resting) {
      cancelAnimation(phase);
      phase.set(withTiming(0, { duration: 250 }));
      cancelAnimation(parkX);
      breath.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true));
      zs.forEach((v, i) => {
        v.set(0);
        v.set(withDelay(i * 800, withRepeat(withTiming(1, { duration: 2400, easing: Easing.in(Easing.quad) }), -1, false)));
      });
    } else {
      cancelAnimation(breath);
      zs.forEach((v) => {
        cancelAnimation(v);
        v.set(0);
      });
      phase.set(0);
      phase.set(withRepeat(withTiming(1, { duration: stepSecs * 1000, easing: Easing.inOut(Easing.sin) }), -1, true));
      // Start from the current offset (wrapped into one tile) so resuming never jumps.
      const start = tileW ? parkX.get() % tileW : 0;
      parkX.set(start);
      parkX.set(withRepeat(withTiming(start - tileW, { duration: scrollSecs * 1000, easing: Easing.linear }), -1, false));
    }
  }, [resting, stepSecs, scrollSecs, tileW, phase, parkX, restO, breath, z0, z1, z2]);

  const parkStyle = useAnimatedStyle(() => ({ transform: [{ translateX: parkX.get() }] }));
  const walkerStyle = useAnimatedStyle(() => ({ opacity: 1 - restO.get() }));
  const rigStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -0.035 * walkerH * phase.get() }, { rotate: `${phase.get()}deg` }],
  }));
  const backLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${-SWING * phase.get()}deg` }] }));
  const frontLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${SWING * phase.get()}deg` }] }));
  const shadowStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - 0.14 * phase.get() }], opacity: 0.18 - 0.06 * phase.get() }));
  const restStyle = useAnimatedStyle(() => ({ opacity: restO.get() }));
  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + 0.022 * breath.get() }, { scaleX: 1 + 0.012 * breath.get() }] }));
  const zFade = (v: number) => {
    'worklet';
    return {
      opacity: v < 0.3 ? v / 0.3 : 1 - (v - 0.3) / 0.7,
      transform: [{ translateX: 14 * v }, { translateY: 10 - 36 * v }],
    };
  };
  const zStyle0 = useAnimatedStyle(() => zFade(z0.get()));
  const zStyle1 = useAnimatedStyle(() => zFade(z1.get()));
  const zStyle2 = useAnimatedStyle(() => zFade(z2.get()));
  const zStyles = [zStyle0, zStyle1, zStyle2];

  return (
    <View style={[st.stage, { height }]}>
      <Animated.View style={[st.park, { width: tileW * 2, height }, parkStyle]}>
        <Image source={ART.park} style={{ width: tileW, height }} contentFit="cover" />
        <Image source={ART.park} style={{ width: tileW, height }} contentFit="cover" />
      </Animated.View>

      <Animated.View pointerEvents="none" style={[st.center, { bottom: height * 0.05, width: walkerW, height: walkerH, marginLeft: -walkerW / 2 }, walkerStyle]}>
        <Animated.View style={[st.shadow, shadowStyle]} />
        <Animated.View style={[StyleSheet.absoluteFill, rigStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: HIP_BACK }, backLeg]}>
            <Image source={ART.legBack} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: HIP_FRONT }, frontLeg]}>
            <Image source={ART.legFront} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
          <Image source={ART.body} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[st.center, { bottom: height * 0.04, width: height * 0.62, height: height * 0.62 * (520 / 431), marginLeft: -height * 0.31 }, restStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '60% 100%' }, breathStyle]}>
          <Image source={ART.rest} style={StyleSheet.absoluteFill} contentFit="contain" />
        </Animated.View>
        <View style={st.zz}>
          {['z', 'z', 'z'].map((c, i) => (
            <Animated.Text key={i} style={[st.zText, { fontSize: 24 - i * 5 }, zStyles[i]]}>
              {c}
            </Animated.Text>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  stage: { borderRadius: 30, overflow: 'hidden', backgroundColor: '#8FD06A' },
  park: { position: 'absolute', left: 0, top: 0, flexDirection: 'row' },
  center: { position: 'absolute', left: '50%' },
  shadow: { position: 'absolute', left: '12%', right: '8%', bottom: '-2%', height: '6%', borderRadius: 999, backgroundColor: '#143C14' },
  zz: { position: 'absolute', right: '12%', top: '8%', flexDirection: 'row', gap: 2 },
  zText: { fontFamily: F.display, color: '#fff', textShadowColor: 'rgba(0,0,0,.25)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
});
