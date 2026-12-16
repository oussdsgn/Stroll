import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountUp } from '@/components/count-up';
import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { ArrowIcon, BellIcon, BoltIcon, FlameIcon } from '@/components/icons';
import { RouteMap } from '@/components/route-map';
import { Bar, Card, SportIcon, T, s } from '@/components/ui';
import { C, G, R, TAB_SPACE, TYPE } from '@/constants/theme';
import { challengeFor, challengeProgress, fmt, kcalOn, kmOn, mmss, sessionLine, sessionTitle, SPORTS, stepsOn, streak, todayKey } from '@/lib/game';
import { readHeartRate } from '@/lib/health';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

const ART = {
  park: require('@/assets/images/stroll/park-loop.jpg'),
  body: require('@/assets/images/stroll/walker-body.webp'),
  legBack: require('@/assets/images/stroll/walker-leg-back.webp'),
  legFront: require('@/assets/images/stroll/walker-leg-front.webp'),
  avatar: require('@/assets/images/stroll/cheer.jpg'),
  run: require('@/assets/images/stroll/runner.webp'),
  cycle: require('@/assets/images/stroll/cyclist.webp'),
  swim: require('@/assets/images/stroll/swimmer.webp'),
  walk: require('@/assets/images/stroll/walker-rest.webp'),
};
const WALK_RATIO = 407 / 225;

/** The park with the walker standing on the path: Home's backdrop, which the glass refracts. */
function HomeScene({ sceneH, winW }: { sceneH: number; winW: number }) {
  const walkerH = sceneH * 0.5;
  const walkerW = walkerH / WALK_RATIO;
  return (
    <>
      <BlurredPark shift={0.25} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: sceneH, overflow: 'hidden' }}>
        <Image source={ART.park} style={{ position: 'absolute', left: -sceneH * 1.23, top: 0, width: sceneH * 4, height: sceneH }} />
        <View style={{ position: 'absolute', left: winW * 0.58, top: sceneH * 0.885 - walkerH, width: walkerW, height: walkerH }}>
          <View style={styles.shadow} />
          <Image source={ART.legBack} style={[StyleSheet.absoluteFill, { transformOrigin: '43.3% 68.3%', transform: [{ rotate: '5deg' }] }]} contentFit="contain" />
          <Image source={ART.legFront} style={[StyleSheet.absoluteFill, { transformOrigin: '60% 68.3%', transform: [{ rotate: '-4deg' }] }]} contentFit="contain" />
          <Image source={ART.body} style={StyleSheet.absoluteFill} contentFit="contain" />
        </View>
      </View>
    </>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const { state, live } = useStroll();
  const now = useNow();
  const t = todayKey();
  const h = new Date().getHours();
  const c = challengeFor(t);
  const cv = challengeProgress(state, null, t);
  const cpct = Math.min(100, (cv / c.max) * 100);
  const last = state.sessions[0];
  const steps = stepsOn(state, t);
  const sceneH = Math.round(Math.max(440, winH * 0.6));

  const [bpm, setBpm] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let on = true;
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      readHeartRate(midnight.getTime()).then((x) => on && setBpm(x.length ? x[x.length - 1].bpm : null));
      return () => {
        on = false;
      };
    }, []),
  );

  return (
    <GlassScreen bg={C.grass} backdrop={<HomeScene sceneH={sceneH} winW={winW} />}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: TAB_SPACE + insets.bottom + 8, paddingHorizontal: 16, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ minHeight: sceneH - 30 - insets.top - 14, gap: 14 }}>
          <View style={styles.head}>
            <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.navigate('/profile')}>
              <Glass radius={R.pill} interactive style={[s.row, { gap: 10, padding: 4, paddingRight: 16 }]}>
                <View style={styles.avatar}>
                  <Image source={ART.avatar} style={{ width: 122, height: 122, marginLeft: -41, marginTop: -10 }} />
                </View>
                <View>
                  <T style={{ fontSize: TYPE.micro, color: C.muted }}>{h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</T>
                  <T w="heavy" style={{ fontSize: TYPE.heading }} numberOfLines={1}>
                    {state.name || 'Athlete'}
                  </T>
                </View>
              </Glass>
            </Pressable>
            <View style={[s.row, { gap: 8 }]}>
              <Glass radius={R.pill} style={styles.streak}>
                <FlameIcon size={16} color={C.orange} />
                <T w="heavy" accessibilityLabel={`${streak(state)} day streak`}>
                  {streak(state)}
                </T>
              </Glass>
              <GlassButton label="Planned workouts" size={44} onPress={() => router.push({ pathname: '/workout', params: { sport: 'walk' } })}>
                <BellIcon size={20} color={C.ink} />
                {state.plans.some((p) => p.at > now) ? <View style={styles.dot} /> : null}
              </GlassButton>
            </View>
          </View>

          {live ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/live')}>
              <Glass tone="dark" radius={R.md} interactive style={styles.liveBanner}>
                <View style={styles.liveDot} />
                <T w="heavy" style={{ color: C.white, flex: 1 }}>
                  {SPORTS[live.sport].verb} · {mmss(live.secs)}
                </T>
                <T w="heavy" style={{ color: C.lime }}>
                  Back to it
                </T>
              </Glass>
            </Pressable>
          ) : null}

          <Pressable accessibilityRole="button" accessibilityLabel="Today's activity" onPress={() => router.navigate('/activity')} style={{ alignSelf: 'flex-start' }}>
            <Glass radius={R.lg} interactive style={styles.today}>
              <T style={{ fontSize: TYPE.body, color: C.muted }}>Today</T>
              <CountUp value={steps} format={fmt} style={styles.todayBig} />
              <T style={{ fontSize: TYPE.label, color: C.muted }}>of {fmt(state.goal)} steps</T>
              <Bar pct={(steps / state.goal) * 100} height={10} track={G.track} style={{ marginTop: 10 }} />
              <View style={styles.mini}>
                <Mini v={kmOn(state, t).toFixed(1)} l="km" />
                <Mini v={fmt(kcalOn(state, t))} l="kcal" />
                <Mini v={bpm ? String(bpm) : '–'} l="bpm" />
              </View>
            </Glass>
          </Pressable>
        </View>

        <Pressable accessibilityRole="button" onPress={() => router.push('/challenge')}>
          <Glass tone="purple" radius={R.lg} interactive style={{ padding: 16 }}>
            <View style={[s.row, { gap: 8 }]}>
              <View style={styles.boltWrap}>
                <BoltIcon size={16} />
              </View>
              <T w="heavy" style={{ color: C.white, fontSize: TYPE.body, flex: 1 }}>
                Daily challenge
              </T>
              <Glass tone="lime" radius={R.pill} style={{ paddingHorizontal: 10, paddingVertical: 4 }}>
                <T w="heavy" style={{ fontSize: TYPE.micro }}>
                  {cpct >= 100 ? 'Done' : `+${c.xp} XP`}
                </T>
              </Glass>
            </View>
            <T w="heavy" style={{ color: C.white, fontSize: TYPE.heading, marginTop: 10 }}>
              {c.title}
            </T>
            <T w="semi" style={{ color: '#F1EEFF', fontSize: TYPE.body, lineHeight: 19, marginTop: 2 }}>
              {c.desc}
            </T>
            <View style={[s.row, { justifyContent: 'space-between', marginTop: 12 }]}>
              {c.intervals ? (
                <View style={[s.row, { gap: 6 }]} accessibilityLabel={`${Math.min(c.intervals.rounds, Math.floor(cv / (c.intervals.brisk + c.intervals.easy)))} of ${c.intervals.rounds} rounds done`}>
                  {Array.from({ length: c.intervals.rounds }, (_, i) => (
                    <View key={i} style={[styles.seg, cv >= (i + 1) * (c.intervals!.brisk + c.intervals!.easy) && { backgroundColor: C.lime }]} />
                  ))}
                </View>
              ) : (
                <View style={{ flex: 1, marginRight: 14 }}>
                  <Bar pct={cpct} color={C.lime} track="rgba(255,255,255,.3)" style={{ marginTop: 0 }} />
                </View>
              )}
              <View style={styles.cta}>
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  {cpct >= 100 ? 'View' : cv > 0 ? 'Continue' : 'Start'}
                </T>
              </View>
            </View>
          </Glass>
        </Pressable>

        {last ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${sessionTitle(last)}, open summary`} onPress={() => router.push({ pathname: '/summary', params: { id: last.id } })}>
            <Glass radius={R.lg} interactive style={styles.recent}>
              {last.route.length > 1 ? (
                <RouteMap route={last.route} height={64} width={64} color={SPORTS[last.sport].color} radius={R.md} />
              ) : (
                <View style={[styles.recentArt, { backgroundColor: SPORTS[last.sport].soft }]}>
                  <Image source={ART[last.sport]} contentFit="contain" style={{ width: 56, height: 56 }} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={[s.row, { gap: 6 }]}>
                  <View style={[styles.sportDot, { backgroundColor: SPORTS[last.sport].color }]}>
                    <SportIcon sport={last.sport} size={12} />
                  </View>
                  <T w="heavy" style={{ fontSize: TYPE.body, flex: 1 }} numberOfLines={1}>
                    {sessionTitle(last)}
                  </T>
                </View>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, marginTop: 2 }} numberOfLines={1}>
                  {sessionLine(last)}
                </T>
              </View>
              <View style={{ marginRight: 8 }}>
                <ArrowIcon size={18} color={C.ink} />
              </View>
            </Glass>
          </Pressable>
        ) : (
          <Card style={{ alignItems: 'center', paddingVertical: 20, gap: 4 }}>
            <T w="heavy" style={{ fontSize: TYPE.body }}>
              Your first workout will show here
            </T>
            <T w="semi" style={{ fontSize: TYPE.body, color: C.muted, textAlign: 'center' }}>
              Tap the lime button below to walk, run, ride or swim.
            </T>
          </Card>
        )}
      </ScrollView>
    </GlassScreen>
  );
}

function Mini({ v, l }: { v: string; l: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T w="heavy" style={{ fontSize: TYPE.body }}>
        {v}
      </T>
      <T style={{ fontSize: TYPE.micro, color: C.muted }}>{l}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatar: { width: 40, height: 40, borderRadius: R.pill, backgroundColor: C.lime, overflow: 'hidden' },
  streak: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  dot: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: R.pill, backgroundColor: C.pink, borderWidth: 2, borderColor: C.white },
  liveBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  liveDot: { width: 9, height: 9, borderRadius: R.pill, backgroundColor: C.lime },
  today: { width: 200, padding: 16 },
  todayBig: { fontSize: TYPE.hero, lineHeight: 44, letterSpacing: -1, marginTop: 2 },
  mini: { flexDirection: 'row', gap: 4, marginTop: 12 },
  boltWrap: { width: 30, height: 30, borderRadius: R.pill, backgroundColor: 'rgba(255,255,255,.22)', alignItems: 'center', justifyContent: 'center' },
  seg: { width: 34, height: 8, borderRadius: R.pill, backgroundColor: 'rgba(255,255,255,.3)' },
  cta: { backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 16, paddingVertical: 8 },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 },
  recentArt: { width: 64, height: 64, borderRadius: R.md, alignItems: 'center', justifyContent: 'center' },
  sportDot: { width: 20, height: 20, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  shadow: { position: 'absolute', left: '14%', right: '8%', bottom: '-3%', height: '7%', borderRadius: R.pill, backgroundColor: 'rgba(60,50,120,0.22)' },
});
