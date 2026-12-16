import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackIcon, CloseIcon } from '@/components/icons';
import { BlurredPark, GlassScreen } from '@/components/glass';
import { Card, RoundButton, SportIcon, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { fmt, mmss, monthlyTotals, pace, sessionLine, sessionTitle, speedKmh, SPORT_LIST, SPORTS, swimPace, type Sport } from '@/lib/game';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

export default function Workout() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ sport?: Sport }>();
  const [sport, setSport] = useState<Sport>(params.sport && SPORTS[params.sport] ? params.sport : 'walk');
  const { state, live, startWorkout, removePlan } = useStroll();
  const now = useNow();
  const meta = SPORTS[sport];
  const months = monthlyTotals(state, sport, 8);
  const metric = (m: (typeof months)[number]) => (sport === 'swim' ? m.meters : m.meters / 1000);
  const max = Math.max(...months.map(metric), 0.001);
  const [picked, setPicked] = useState(7);
  const sel = months[picked];
  const plans = state.plans.filter((p) => p.at > now - 3_600_000);
  const history = state.sessions.filter((x) => x.sport === sport).slice(0, 6);

  const unitVal = (m: (typeof months)[number]) => (sport === 'swim' ? `${fmt(m.meters)} m` : `${(m.meters / 1000).toFixed(1)} km`);
  const third =
    sport === 'cycle' ? `${speedKmh(sel.secs, sel.meters).toFixed(1)} km/h` : sport === 'swim' ? `${swimPace(sel.secs, sel.meters)} /100m` : `${pace(sel.secs, sel.meters)} /km`;

  const go = async () => {
    if (!live) await startWorkout(sport);
    router.push('/live');
  };

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.6} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <RoundButton label="Back" onPress={() => router.back()}>
          <BackIcon color={C.ink} />
        </RoundButton>
        <T w="heavy" style={{ fontSize: 22 }}>
          Workout details
        </T>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
        {SPORT_LIST.map((sp) => {
          const on = sp === sport;
          return (
            <Pressable key={sp} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setSport(sp)} style={[styles.tab, on && { backgroundColor: C.ink }]}>
              {on ? <View style={[styles.tabDot, { backgroundColor: SPORTS[sp].color }]} /> : null}
              <T w={on ? 'heavy' : 'bold'} style={{ fontSize: 13, color: on ? '#fff' : C.ink }}>
                {SPORTS[sp].label}
              </T>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ padding: 16, borderRadius: 26 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T w="heavy" style={{ fontSize: 16 }}>
            {meta.label === 'Cycle' ? 'Cycling' : meta.verb} progress
          </T>
          <T style={{ fontSize: 12, color: C.muted }}>Monthly</T>
        </View>
        <View style={styles.chart}>
          {months.map((m, i) => {
            const h = Math.max(10, (metric(m) / max) * 130);
            const on = i === picked;
            return (
              <Pressable key={m.label + i} accessibilityRole="button" accessibilityLabel={`${m.label}: ${unitVal(m)}`} onPress={() => setPicked(i)} style={styles.col}>
                {on && metric(m) > 0 ? (
                  <View style={styles.tip}>
                    <T w="heavy" style={{ fontSize: 10 }}>
                      {unitVal(m)}
                    </T>
                  </View>
                ) : null}
                <View style={[styles.barCol, { height: h, backgroundColor: on ? C.ink : i > picked ? C.lavender2 : C.line }]} />
                <T w={on ? 'heavy' : 'bold'} style={{ fontSize: 11, color: on ? C.ink : C.muted, marginTop: 6 }}>
                  {m.label}
                </T>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.pill}>
          <T w="heavy" style={styles.pillT}>
            {unitVal(sel)}
          </T>
          <T w="heavy" style={styles.pillT}>
            {fmt(sel.kcal)} kcal
          </T>
          <T w="heavy" style={styles.pillT}>
            {sel.meters ? third : `${sel.count} done`}
          </T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Start a ${meta.noun}`} onPress={go} style={[styles.pillGo, { backgroundColor: meta.color }]}>
            <SportIcon sport={sport} size={16} />
          </Pressable>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T w="heavy" style={{ fontSize: 17 }}>
          Workout schedule
        </T>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/plan', params: { sport } })} style={styles.plan}>
          <T w="heavy" style={{ fontSize: 12 }}>
            + Plan
          </T>
        </Pressable>
      </View>
      {plans.length ? (
        <View style={{ gap: 8 }}>
          {plans.map((p) => (
            <View key={p.id} style={styles.planRow}>
              <View style={[styles.stripe, { backgroundColor: SPORTS[p.sport].color }]} />
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: 14 }}>
                  {p.title}
                </T>
                <T w="semi" style={{ fontSize: 12, color: C.muted }}>
                  {new Date(p.at).toLocaleString('en-US', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  {p.notifId ? ' · reminder on' : ''}
                </T>
              </View>
              <View style={[styles.tag, { backgroundColor: SPORTS[p.sport].soft }]}>
                <T w="heavy" style={{ fontSize: 11, color: SPORTS[p.sport].ink }}>
                  {SPORTS[p.sport].label}
                </T>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${p.title}`} hitSlop={10} onPress={() => removePlan(p.id)}>
                <CloseIcon size={16} color={C.muted} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Card>
          <T w="semi" style={{ fontSize: 13, color: C.muted }}>
            Nothing planned. Plan a workout and Stroll reminds you 10 minutes before.
          </T>
        </Card>
      )}

      <T w="heavy" style={{ fontSize: 17 }}>
        Recent {meta.noun}s
      </T>
      {history.length ? (
        <View style={{ gap: 8 }}>
          {history.map((x) => (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/summary', params: { id: x.id } })} style={styles.planRow}>
              <View style={[styles.icon, { backgroundColor: meta.color }]}>
                <SportIcon sport={sport} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: 14 }}>
                  {sessionTitle(x)}
                </T>
                <T w="semi" style={{ fontSize: 12, color: C.muted }} numberOfLines={1}>
                  {sessionLine(x)}
                </T>
              </View>
              <T w="heavy" style={{ fontSize: 13 }}>
                {mmss(x.secs)}
              </T>
            </Pressable>
          ))}
        </View>
      ) : (
        <Card>
          <T w="semi" style={{ fontSize: 13, color: C.muted }}>
            No {meta.noun}s yet.
          </T>
        </Card>
      )}
    </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 99, paddingHorizontal: 13, paddingVertical: 9 },
  tabDot: { width: 8, height: 8, borderRadius: 4 },
  chart: { height: 176, marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  barCol: { width: '100%', borderRadius: 99 },
  tip: { position: 'absolute', top: 0, backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 6, paddingVertical: 3, minWidth: 56, alignItems: 'center', zIndex: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, backgroundColor: C.ink, borderRadius: 99, padding: 6 },
  pillT: { flex: 1, color: '#fff', textAlign: 'center', fontSize: 12 },
  pillGo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  plan: { backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 10 },
  stripe: { width: 6, alignSelf: 'stretch', borderRadius: 99 },
  tag: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
