import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { F } from '@/constants/theme';
import type { Sport } from '@/lib/game';

const ART = {
  park: require('@/assets/images/stroll/park-loop.jpg'),
  body: require('@/assets/images/stroll/walker-body.webp'),
  legBack: require('@/assets/images/stroll/walker-leg-back.webp'),
  legFront: require('@/assets/images/stroll/walker-leg-front.webp'),
  rest: require('@/assets/images/stroll/walker-rest.webp'),
  runner: require('@/assets/images/stroll/runner.webp'),
  cyclist: require('@/assets/images/stroll/cyclist.webp'),
  swimmer: require('@/assets/images/stroll/swimmer.webp'),
};
const PARK_RATIO = 4; // the park strip is 4× wider than tall and repeats seamlessly
const WALK_RATIO = 407 / 225; // walker layers are 225×407; hips at these points
const HIP_BACK = '43.3% 68.3%';
const HIP_FRONT = '60% 68.3%';

const TIMING: Record<Sport, { step: number; scroll: number; bob: number }> = {
  walk: { step: 600, scroll: 16000, bob: 0.035 },
  run: { step: 340, scroll: 8000, bob: 0.06 },
  cycle: { step: 420, scroll: 5000, bob: 0.015 },
  swim: { step: 900, scroll: 6000, bob: 0.06 },
};

/**
 * The live-workout stage. While moving, the athlete animates for the sport and the scenery
 * scrolls; when resting, the scenery stops and walkers/runners sit on their rock and breathe.
 */
export function SportScene({ sport, height, resting, fast = false }: { sport: Sport; height: number; resting: boolean; fast?: boolean }) {
  const tileW = height * PARK_RATIO;
  const t = TIMING[sport];
  const step = fast ? t.step * 0.75 : t.step;
  const scroll = fast ? t.scroll * 0.45 : t.scroll;
  const sits = sport === 'walk' || sport === 'run';

  const phase = useSharedValue(0);
  const scrollX = useSharedValue(0);
  const restO = useSharedValue(resting && sits ? 1 : 0);
  const breath = useSharedValue(0);
  const z0 = useSharedValue(0);
  const z1 = useSharedValue(0);
  const z2 = useSharedValue(0);

  useEffect(() => {
    restO.set(withTiming(resting && sits ? 1 : 0, { duration: 350 }));
    const zs = [z0, z1, z2];
    if (resting) {
      cancelAnimation(phase);
      phase.set(withTiming(0, { duration: 250 }));
      cancelAnimation(scrollX);
      breath.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true));
      zs.forEach((v, i) => {
        v.set(0);
        if (sits) v.set(withDelay(i * 800, withRepeat(withTiming(1, { duration: 2400, easing: Easing.in(Easing.quad) }), -1, false)));
      });
    } else {
      cancelAnimation(breath);
      zs.forEach((v) => {
        cancelAnimation(v);
        v.set(0);
      });
      phase.set(0);
      phase.set(withRepeat(withTiming(1, { duration: step, easing: Easing.inOut(Easing.sin) }), -1, true));
      const W = sport === 'swim' ? 240 : tileW;
      const start = W ? scrollX.get() % W : 0;
      scrollX.set(start);
      scrollX.set(withRepeat(withTiming(start - W, { duration: scroll, easing: Easing.linear }), -1, false));
    }
  }, [resting, sits, sport, step, scroll, tileW, phase, scrollX, restO, breath, z0, z1, z2]);

  const scrollStyle = useAnimatedStyle(() => ({ transform: [{ translateX: scrollX.get() }] }));
  const moverStyle = useAnimatedStyle(() => ({ opacity: 1 - restO.get() }));
  const bobH = height * t.bob;
  const bobStyle = useAnimatedStyle(() => {
    const p = phase.get();
    if (sport === 'run') return { transform: [{ translateY: -bobH * p }, { rotate: `${3 - 4 * p}deg` }] };
    if (sport === 'swim') return { transform: [{ translateY: -bobH * p + bobH / 2 }, { rotate: `${-3 + 6 * p}deg` }] };
    if (sport === 'cycle') return { transform: [{ translateY: -bobH * p }] };
    return { transform: [{ translateY: -bobH * p }, { rotate: `${p}deg` }] };
  });
  const backLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${-24 * phase.get()}deg` }] }));
  const frontLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${24 * phase.get()}deg` }] }));
  const shadowStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 - 0.14 * phase.get() }], opacity: 0.2 - 0.06 * phase.get() }));
  const restStyle = useAnimatedStyle(() => ({ opacity: restO.get() }));
  const breathStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + 0.022 * breath.get() }, { scaleX: 1 + 0.012 * breath.get() }] }));
  const zFade = (v: number) => {
    'worklet';
    return { opacity: v < 0.3 ? v / 0.3 : 1 - (v - 0.3) / 0.7, transform: [{ translateX: 14 * v }, { translateY: 10 - 36 * v }] };
  };
  const zS0 = useAnimatedStyle(() => zFade(z0.get()));
  const zS1 = useAnimatedStyle(() => zFade(z1.get()));
  const zS2 = useAnimatedStyle(() => zFade(z2.get()));

  const walkerH = height * 0.78;
  const walkerW = walkerH / WALK_RATIO;

  return (
    <View style={[st.stage, { height }, sport === 'swim' && { backgroundColor: '#7FCDF0' }]}>
      {sport === 'swim' ? (
        <Animated.View style={[st.lanes, scrollStyle]}>
          {[0.24, 0.5, 0.76].map((y) => (
            <View key={y} style={[st.lane, { top: height * y }]}>
              {Array.from({ length: 40 }, (_, i) => (
                <View key={i} style={[st.buoy, { backgroundColor: i % 4 === 0 ? '#F0568B' : '#fff' }]} />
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

      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, moverStyle]}>
        {sport === 'walk' ? (
          <View style={[st.center, { bottom: height * 0.05, width: walkerW, height: walkerH, marginLeft: -walkerW / 2 }]}>
            <Animated.View style={[st.shadow, shadowStyle]} />
            <Animated.View style={[StyleSheet.absoluteFill, bobStyle]}>
              <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: HIP_BACK }, backLeg]}>
                <Image source={ART.legBack} style={StyleSheet.absoluteFill} contentFit="contain" />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: HIP_FRONT }, frontLeg]}>
                <Image source={ART.legFront} style={StyleSheet.absoluteFill} contentFit="contain" />
              </Animated.View>
              <Image source={ART.body} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          </View>
        ) : sport === 'run' ? (
          <View style={[st.center, { bottom: height * 0.05, width: height * 0.58, height: height * 0.8, marginLeft: -height * 0.29 }]}>
            <Animated.View style={[st.shadow, shadowStyle]} />
            <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 100%' }, bobStyle]}>
              <Image source={ART.runner} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          </View>
        ) : sport === 'cycle' ? (
          <View style={[st.center, { bottom: height * 0.04, width: height * 0.76, height: height * 0.78, marginLeft: -height * 0.38 }]}>
            <Animated.View style={[st.shadow, { left: '4%', right: '4%' }, shadowStyle]} />
            <Animated.View style={[StyleSheet.absoluteFill, bobStyle]}>
              <Image source={ART.cyclist} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          </View>
        ) : (
          <View style={[st.center, { top: height * 0.3, width: height * 0.95, height: height * 0.48, marginLeft: -height * 0.5 }]}>
            <Animated.View style={[StyleSheet.absoluteFill, bobStyle]}>
              <Image source={ART.swimmer} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          </View>
        )}
      </Animated.View>

      {sits ? (
        <Animated.View pointerEvents="none" style={[st.center, { bottom: height * 0.04, width: height * 0.62, height: height * 0.62 * (520 / 512), marginLeft: -height * 0.31 }, restStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '60% 100%' }, breathStyle]}>
            <Image source={ART.rest} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
          <View style={st.zz}>
            {[zS0, zS1, zS2].map((zs, i) => (
              <Animated.Text key={i} style={[st.zText, { fontSize: 24 - i * 5 }, zs]}>
                z
              </Animated.Text>
            ))}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  stage: { borderRadius: 32, overflow: 'hidden', backgroundColor: '#DCD6FF' },
  park: { position: 'absolute', left: 0, top: 0, flexDirection: 'row' },
  lanes: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 2400 },
  lane: { position: 'absolute', left: 0, height: 6, flexDirection: 'row', gap: 6 },
  buoy: { width: 54, height: 6, borderRadius: 3 },
  center: { position: 'absolute', left: '50%' },
  shadow: { position: 'absolute', left: '16%', right: '10%', bottom: '-2%', height: '6%', borderRadius: 999, backgroundColor: '#3C3278' },
  zz: { position: 'absolute', right: '12%', top: '6%', flexDirection: 'row', gap: 2 },
  zText: { fontFamily: F.heavy, color: '#fff', textShadowColor: 'rgba(0,0,0,.25)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } },
});
