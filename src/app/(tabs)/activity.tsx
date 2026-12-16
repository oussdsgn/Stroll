import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Wave } from '@/components/charts';
import { BlurredPark, GlassScreen } from '@/components/glass';
import { CountUp } from '@/components/count-up';
import { Card, SectionHead, SportIcon, T, TickBar } from '@/components/ui';
import { C, TAB_SPACE } from '@/constants/theme';
import { activeBuckets, fmt, mmss, sessionLine, sessionTitle, SPORTS, stepsOn, todayKey } from '@/lib/game';
import { readHeartRate, type HrSample } from '@/lib/health';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

type Period = 'week' | 'month' | 'year';
const SPAN: Record<Period, number> = { week: 7, month: 35, year: 365 };

export default function Activity() {
  const insets = useSafeAreaInsets();
  const { state } = useStroll();
  const now = useNow();
  const [period, setPeriod] = useState<Period>('week');
  const buckets = activeBuckets(state, period);
  const max = Math.max(...buckets.map((b) => b.mins), 1);
  const since = now - SPAN[period] * 86_400_000;
  const inPeriod = state.sessions.filter((x) => x.start >= since);
  const totKm = inPeriod.reduce((a, x) => a + x.meters, 0) / 1000;
  const totKcal = inPeriod.reduce((a, x) => a + x.kcal, 0);
  const totSecs = inPeriod.reduce((a, x) => a + x.secs, 0);
  const steps = stepsOn(state, todayKey());
  const top = buckets.reduce((a, b, i) => (b.mins > buckets[a].mins ? i : a), buckets.length - 1);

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
  const hrVals = hr.filter((_, i) => i % Math.max(1, Math.floor(hr.length / 40)) === 0).map((x) => x.bpm);

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.35} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: TAB_SPACE + insets.bottom + 8, paddingHorizontal: 20, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T w="heavy" style={{ fontSize: 28 }}>
          Activity
        </T>
        <View style={styles.seg} accessibilityRole="tablist">
          {(['week', 'month', 'year'] as Period[]).map((p) => (
            <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: p === period }} onPress={() => setPeriod(p)} style={[styles.segBtn, p === period && { backgroundColor: C.ink }]}>
              <T w={p === period ? 'heavy' : 'bold'} style={{ fontSize: 13, color: p === period ? '#fff' : C.muted }}>
                {p[0].toUpperCase() + p.slice(1)}
              </T>
            </Pressable>
          ))}
        </View>
      </View>

      <Card style={{ padding: 14, borderRadius: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T w="heavy" style={{ fontSize: 15 }}>
            Active minutes
          </T>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/workout', params: { sport: inPeriod[0]?.sport ?? 'walk' } })} hitSlop={8}>
            <T w="heavy" style={{ fontSize: 12, color: C.purpleDeep }}>
              By sport ›
            </T>
          </Pressable>
        </View>
        <View style={styles.chart}>
          {buckets.map((b, i) => (
            <View key={b.label + i} style={styles.col} accessibilityLabel={`${b.label}: ${Math.round(b.mins)} minutes`}>
              {i === top && b.mins > 0 ? (
                <View style={styles.tip}>
                  <T w="heavy" style={{ fontSize: 10 }}>
                    {Math.round(b.mins)} min
                  </T>
                </View>
              ) : null}
              <View style={{ width: '100%', borderRadius: 99, height: Math.max(8, (b.mins / max) * 104), backgroundColor: i === top && b.mins > 0 ? C.ink : b.today ? C.lavender2 : C.line }} />
              <T style={{ fontSize: 10, color: b.today ? C.ink : C.muted, marginTop: 5 }} numberOfLines={1}>
                {b.label}
              </T>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          {[`${totKm.toFixed(1)} km`, `${fmt(totKcal)} kcal`, mmss(totSecs)].map((v) => (
            <View key={v} style={styles.sumPill}>
              <T w="heavy" style={{ fontSize: 12 }}>
                {v}
              </T>
            </View>
          ))}
        </View>
      </Card>

      <Card style={{ padding: 14, borderRadius: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
          <T w="heavy" style={{ fontSize: 15 }}>
            Daily steps
          </T>
          <T style={{ fontSize: 12, color: C.muted }}>Goal {fmt(state.goal)}</T>
        </View>
        <TickBar pct={(steps / state.goal) * 100} height={26} />
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 8 }}>
          <CountUp value={steps} format={fmt} style={{ fontSize: 26 }} />
          <T style={{ fontSize: 12, color: C.muted }}>steps today</T>
        </View>
      </Card>

      <Card style={{ padding: 14, borderRadius: 24 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T w="heavy" style={{ fontSize: 15 }}>
            Heart rate
          </T>
          <T style={{ fontSize: 12, color: C.muted }}>From Health Connect</T>
        </View>
        {hrVals.length > 1 ? (
          <>
            <View style={{ marginTop: 8 }}>
              <Wave values={hrVals} height={62} color={C.pink} fill={C.pinkSoft} dot />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <T w="heavy" style={{ fontSize: 26 }}>
                {Math.min(...hr.map((x) => x.bpm))}
              </T>
              <T style={{ fontSize: 12, color: C.muted }}>bpm lowest · {Math.max(...hr.map((x) => x.bpm))} peak today</T>
            </View>
          </>
        ) : (
          <T w="semi" style={{ fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 19 }}>
            No heart rate today. A watch or fitness band that saves to Health Connect (Android) will show here.
          </T>
        )}
      </Card>

      <SectionHead title="All workouts" />
      {state.sessions.length ? (
        <View style={{ gap: 8 }}>
          {state.sessions.slice(0, 15).map((x) => (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/summary', params: { id: x.id } })} style={styles.row}>
              <View style={[styles.icon, { backgroundColor: SPORTS[x.sport].color }]}>
                <SportIcon sport={x.sport} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: 14 }}>
                  {sessionTitle(x)}
                </T>
                <T w="semi" style={{ fontSize: 12, color: C.muted }} numberOfLines={1}>
                  {sessionLine(x)}
                </T>
              </View>
            </Pressable>
          ))}
        </View>
      ) : (
        <Card>
          <T w="semi" style={{ fontSize: 13, color: C.muted }}>
            Your walks, runs, rides and swims will be listed here.
          </T>
        </Card>
      )}
    </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 99, padding: 4 },
  segBtn: { borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  chart: { height: 140, marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  tip: { position: 'absolute', top: 0, backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 6, paddingVertical: 3, minWidth: 48, alignItems: 'center', zIndex: 2 },
  sumPill: { flex: 1, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 99, paddingVertical: 7, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 10 },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
