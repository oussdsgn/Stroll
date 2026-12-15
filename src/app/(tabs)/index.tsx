import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlagIcon, FlameIcon, PlayIcon } from '@/components/icons';
import { Bar, Card, IconTile, T, s } from '@/components/ui';
import { C, F, TAB_SPACE } from '@/constants/theme';
import { fmt, kcal, km, level, secsOn, stepsOn, streak, todayKey, xp } from '@/lib/game';
import { useStroll } from '@/lib/store';

function Floating({ v, style, children }: { v: SharedValue<number>; style: object; children: ReactNode }) {
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: -6 * v.get() }] }));
  return <Animated.View style={[styles.stat, style, a]}>{children}</Animated.View>;
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { state, session, startWalk } = useStroll();
  const t = todayKey();
  const steps = stepsOn(state, t);
  const pct = Math.min(100, Math.round((steps / state.goal) * 100));
  const h = new Date().getHours();

  const f1 = useSharedValue(0);
  const f2 = useSharedValue(0);
  const f3 = useSharedValue(0);
  const pulse = useSharedValue(0);
  useEffect(() => {
    [f1, f2, f3].forEach((v, i) =>
      v.set(withDelay(i * 1300, withRepeat(withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }), -1, true))),
    );
    pulse.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false));
  }, [f1, f2, f3, pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - pulse.get()), transform: [{ scale: 1 + 0.6 * pulse.get() }] }));

  const onStart = async () => {
    if (!session) await startWalk();
    router.push('/walk');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingBottom: TAB_SPACE + insets.bottom }} bounces={false}>
      <View style={{ height: 600 + insets.top, backgroundColor: C.heroSky }}>
        <Image source={require('@/assets/images/stroll/walk.jpg')} style={[StyleSheet.absoluteFill, { top: insets.top - 60 }]} contentFit="cover" contentPosition="top" />

        <View style={[styles.top, { top: insets.top + 12 }]}>
          <View style={[s.row, { gap: 10 }]}>
            <View style={styles.avatar}>
              <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 120, height: 120, marginLeft: -37, marginTop: -8 }} />
            </View>
            <View>
              <T style={{ color: '#fff', fontSize: 12 }}>{h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</T>
              <T style={{ color: '#fff', fontSize: 16, fontFamily: F.bodyBlack }}>{state.name || 'Walker'}</T>
            </View>
          </View>
          <View style={[s.row, { gap: 6 }]}>
            <View style={styles.streak}>
              <FlameIcon size={15} color={C.orange} />
              <T style={{ color: C.orangeInk, fontFamily: F.bodyBlack }}>{streak(state)}</T>
            </View>
            <View style={styles.lvl}>
              <T style={{ color: '#fff', fontFamily: F.bodyBlack }}>Lv {level(state).L}</T>
            </View>
          </View>
        </View>

        <T display style={[styles.title, { top: insets.top + 74 }]}>
          Let’s Go{'\n'}for a Walk?
        </T>
        <T style={[styles.lead, { top: insets.top + 160 }]}>Every step earns XP. Keep your streak alive.</T>

        <Floating v={f1} style={{ left: 16, top: insets.top + 236, backgroundColor: '#FF8A3D' }}>
          <T style={styles.statLabel}>Steps</T>
          <T display style={styles.statVal}>
            {fmt(steps)}
          </T>
        </Floating>
        <Floating v={f2} style={{ right: 16, top: insets.top + 300, backgroundColor: C.blue }}>
          <T style={styles.statLabel}>Distance</T>
          <T display style={styles.statVal}>
            {km(state, steps).toFixed(1)}
            <T style={styles.statUnit}> km</T>
          </T>
        </Floating>
        <Floating v={f3} style={{ left: 16, top: insets.top + 370, backgroundColor: C.pink }}>
          <T style={styles.statLabel}>Calories</T>
          <T display style={styles.statVal}>
            {fmt(kcal(state, steps))}
            <T style={styles.statUnit}> kcal</T>
          </T>
        </Floating>
      </View>

      <View style={styles.panel}>
        <Pressable accessibilityRole="button" onPress={onStart} style={({ pressed }) => [styles.start, pressed && { transform: [{ scale: 0.97 }] }]}>
          <View style={styles.play}>
            <Animated.View style={[styles.playRing, ring]} />
            <PlayIcon />
          </View>
          <T display style={{ color: '#fff', fontSize: 22 }}>
            {session ? 'Resume Walk' : 'Start Walk'}
          </T>
        </Pressable>

        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          <Card style={s.row}>
            <IconTile bg={C.sunBg}>
              <FlagIcon color="#E0920B" />
            </IconTile>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T style={{ fontFamily: F.bodyBlack, fontSize: 14 }}>Daily goal: {fmt(state.goal)} steps</T>
                <T style={{ fontFamily: F.bodyBlack, fontSize: 14, color: C.deep }}>{pct}%</T>
              </View>
              <Bar pct={pct} />
            </View>
          </Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Card style={[styles.mini, { flex: 1 }]}>
              <T style={s.small}>XP</T>
              <T display style={{ fontSize: 18 }}>
                {fmt(xp(state))}
              </T>
            </Card>
            <Card style={[styles.mini, { flex: 1 }]}>
              <T style={s.small}>Active</T>
              <T display style={{ fontSize: 18 }}>
                {Math.round(secsOn(state, t) / 60)} min
              </T>
            </Card>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatar: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: '#fff', backgroundColor: C.leaf, overflow: 'hidden' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.orangeBg, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  lvl: { backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 99, paddingHorizontal: 11, paddingVertical: 6 },
  title: { position: 'absolute', left: 18, color: '#fff', fontSize: 40, lineHeight: 42, textShadowColor: 'rgba(0,0,0,.18)', textShadowRadius: 10 },
  lead: { position: 'absolute', left: 18, width: 180, color: '#E9F8DF', fontSize: 13, lineHeight: 18 },
  stat: { position: 'absolute', width: 96, borderWidth: 3, borderColor: '#fff', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 8, elevation: 4, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  statLabel: { color: '#fff', fontSize: 11, fontFamily: F.bodyBold },
  statVal: { color: '#fff', fontSize: 21, lineHeight: 24 },
  statUnit: { color: '#fff', fontSize: 11 },
  panel: { marginTop: -40, backgroundColor: C.cream, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingTop: 50 },
  start: {
    position: 'absolute',
    top: -32,
    alignSelf: 'center',
    width: 250,
    height: 64,
    borderRadius: 999,
    backgroundColor: C.ink,
    borderWidth: 4,
    borderColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 2,
    elevation: 8,
    shadowColor: C.ink,
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 10 },
  },
  play: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  playRing: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: C.lime },
  mini: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
});
