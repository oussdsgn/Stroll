import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sticks, Wave } from '@/components/charts';
import { CountUp } from '@/components/count-up';
import { BellIcon, BoltIcon, ExpandIcon, FlameIcon, HeartIcon, StepsIcon } from '@/components/icons';
import { RouteMap } from '@/components/route-map';
import { Bar, Card, SectionHead, SportIcon, T, s } from '@/components/ui';
import { C, TAB_SPACE } from '@/constants/theme';
import { challengeFor, challengeProgress, fmt, kcalOn, lastDays, mmss, sessionLine, sessionTitle, SPORTS, stepsOn, streak, todayKey } from '@/lib/game';
import { readHeartRate, type HrSample } from '@/lib/health';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

const ART = {
  avatar: require('@/assets/images/stroll/cheer.jpg'),
  run: require('@/assets/images/stroll/runner.webp'),
  cycle: require('@/assets/images/stroll/cyclist.webp'),
  swim: require('@/assets/images/stroll/swimmer.webp'),
  walk: require('@/assets/images/stroll/walker-rest.webp'),
};

export default function Home() {
  const insets = useSafeAreaInsets();
  const { state, live } = useStroll();
  const now = useNow();
  const t = todayKey();
  const h = new Date().getHours();
  const days = lastDays(7);
  const c = challengeFor(t);
  const cv = challengeProgress(state, null, t);
  const cpct = Math.min(100, (cv / c.max) * 100);
  const last = state.sessions[0];

  const [hr, setHr] = useState<HrSample[]>([]);
  useFocusEffect(
    useCallback(() => {
      let on = true;
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      readHeartRate(midnight.getTime()).then((x) => on && setHr(x));
      return () => {
        on = false;
      };
    }, []),
  );
  const hrVals = hr.filter((_, i) => i % Math.max(1, Math.floor(hr.length / 24)) === 0).map((x) => x.bpm);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.page }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: TAB_SPACE + insets.bottom + 8, gap: 16 }}>
      <View style={[styles.pad, styles.head]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.navigate('/profile')} style={[s.row, { gap: 10 }]}>
          <View style={styles.avatar}>
            <Image source={ART.avatar} style={{ width: 140, height: 140, marginLeft: -47, marginTop: -12 }} />
          </View>
          <View>
            <T style={{ fontSize: 12, color: C.muted }}>{h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}</T>
            <T w="heavy" style={{ fontSize: 17 }}>
              {state.name || 'Athlete'}
            </T>
          </View>
        </Pressable>
        <View style={[s.row, { gap: 8 }]}>
          <View style={styles.streak}>
            <FlameIcon size={15} color={C.orange} />
            <T w="heavy" style={{ color: C.orangeInk }}>
              {streak(state)}
            </T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Planned workouts" onPress={() => router.push({ pathname: '/workout', params: { sport: 'walk' } })} style={styles.iconBtn}>
            <BellIcon size={20} color={C.ink} />
            {state.plans.some((p) => p.at > now) ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>
      </View>

      {live ? (
        <Pressable accessibilityRole="button" onPress={() => router.push('/live')} style={[styles.pad]}>
          <View style={styles.liveBanner}>
            <View style={styles.liveDot} />
            <T w="heavy" style={{ color: '#fff', flex: 1 }}>
              {SPORTS[live.sport].verb} · {mmss(live.secs)}
            </T>
            <T w="heavy" style={{ color: C.lime }}>
              Back to it ›
            </T>
          </View>
        </Pressable>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => router.push('/challenge')} style={styles.pad}>
        <View style={styles.challenge}>
          <View style={[s.row, { gap: 8 }]}>
            <View style={styles.boltWrap}>
              <BoltIcon size={16} />
            </View>
            <T w="heavy" style={{ color: '#fff', fontSize: 15, flex: 1 }}>
              Daily Challenge
            </T>
            <View style={styles.xp}>
              <T w="heavy" style={{ fontSize: 11 }}>
                {cpct >= 100 ? 'Done' : `+${c.xp} XP`}
              </T>
            </View>
          </View>
          <T w="heavy" style={{ color: '#fff', fontSize: 17, marginTop: 10 }}>
            {c.title}
          </T>
          <T w="semi" style={{ color: C.lavender, fontSize: 13, lineHeight: 19, marginTop: 2, maxWidth: 260 }}>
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
              <T w="heavy" style={{ fontSize: 13 }}>
                {cpct >= 100 ? 'View' : cv > 0 ? 'Continue ›' : 'Start ›'}
              </T>
            </View>
          </View>
        </View>
      </Pressable>

      <View style={[styles.pad, { gap: 10 }]}>
        <SectionHead title="Today Stats" right="See all ›" onRight={() => router.navigate('/activity')} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }} style={{ marginTop: -6 }}>
        <StatCard icon={<StepsIcon size={12} color={C.ink} />} iconBg={C.lime} label="Steps" tint={C.limeSoft}>
          <Wave values={days.map((k) => stepsOn(state, k))} height={46} color="#7FB51E" fill="#D9F29A" />
          <View style={styles.statVal}>
            <CountUp value={stepsOn(state, t)} format={fmt} style={{ fontSize: 22 }} />
            <T style={{ fontSize: 11, color: '#5C6B3A' }}>steps</T>
          </View>
        </StatCard>
        <StatCard icon={<FlameIcon size={12} color={C.ink} />} iconBg="#BFE6F8" label="Calories" tint="#E2F3FB">
          <Sticks values={days.map((k) => kcalOn(state, k))} height={46} color={C.sky} />
          <View style={styles.statVal}>
            <CountUp value={kcalOn(state, t)} format={fmt} style={{ fontSize: 22 }} />
            <T style={{ fontSize: 11, color: '#2E5F78' }}>kcal</T>
          </View>
        </StatCard>
        <StatCard icon={<HeartIcon size={12} color={C.ink} />} iconBg="#FCD3E0" label="Heart rate" tint={C.pinkSoft}>
          {hrVals.length > 1 ? (
            <>
              <Wave values={hrVals} height={46} color={C.pink} />
              <View style={styles.statVal}>
                <CountUp value={hr[hr.length - 1].bpm} format={fmt} style={{ fontSize: 22 }} />
                <T style={{ fontSize: 11, color: C.pinkInk }}>bpm</T>
              </View>
            </>
          ) : (
            <T w="semi" style={{ fontSize: 12, color: C.pinkInk, lineHeight: 17, height: 74, paddingTop: 6 }}>
              Wear a watch that saves heart rate to Health Connect to see it here.
            </T>
          )}
        </StatCard>
      </ScrollView>

      <View style={[styles.pad, { gap: 10 }]}>
        <SectionHead title="Recent Activity" right={last ? 'See all ›' : undefined} onRight={() => router.navigate('/activity')} />
        {last ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${sessionTitle(last)}, open summary`} onPress={() => router.push({ pathname: '/summary', params: { id: last.id } })}>
            {last.route.length > 1 ? (
              <RouteMap route={last.route} height={212} color={SPORTS[last.sport].color} radius={24} />
            ) : (
              <View style={[styles.artCard, { backgroundColor: SPORTS[last.sport].soft }]}>
                <Image source={ART[last.sport]} contentFit="contain" style={{ width: 200, height: 150 }} />
              </View>
            )}
            <View style={styles.expand}>
              <ExpandIcon color={C.ink} />
            </View>
            <View style={styles.recent}>
              <View style={[styles.sportDot, { backgroundColor: SPORTS[last.sport].color }]}>
                <SportIcon sport={last.sport} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: 14 }}>
                  {sessionTitle(last)}
                </T>
                <T w="semi" style={{ fontSize: 12, color: C.muted }} numberOfLines={1}>
                  {sessionLine(last)}
                </T>
              </View>
            </View>
          </Pressable>
        ) : (
          <Card style={{ alignItems: 'center', paddingVertical: 22, gap: 6 }}>
            <T w="heavy" style={{ fontSize: 15 }}>
              Your first workout will show here
            </T>
            <T w="semi" style={{ fontSize: 13, color: C.muted, textAlign: 'center' }}>
              Tap the purple button below to walk, run, ride or swim.
            </T>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

function StatCard({ icon, iconBg, label, tint, children }: { icon: React.ReactNode; iconBg: string; label: string; tint: string; children: React.ReactNode }) {
  return (
    <View style={styles.stat}>
      <View style={[s.row, { gap: 6 }]}>
        <View style={[styles.statIcon, { backgroundColor: iconBg }]}>{icon}</View>
        <T style={{ fontSize: 12 }}>{label}</T>
      </View>
      <View style={[styles.statInner, { backgroundColor: tint }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 20 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.lime, overflow: 'hidden' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.orangeSoft, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: C.line2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: C.pink, borderWidth: 2, borderColor: '#fff' },
  liveBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.ink, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.lime },
  challenge: { backgroundColor: C.purple, borderRadius: 26, padding: 16 },
  boltWrap: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,.2)', alignItems: 'center', justifyContent: 'center' },
  xp: { backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
  seg: { width: 34, height: 8, borderRadius: 99, backgroundColor: 'rgba(255,255,255,.3)' },
  cta: { backgroundColor: '#fff', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  stat: { width: 152, backgroundColor: '#fff', borderRadius: 22, padding: 10 },
  statIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  statInner: { marginTop: 8, borderRadius: 16, padding: 8, paddingBottom: 6 },
  statVal: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 2 },
  artCard: { height: 212, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  expand: { position: 'absolute', right: 12, top: 12, width: 34, height: 34, borderRadius: 17, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  recent: { position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: '#fff', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10, shadowColor: C.ink, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  sportDot: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
