import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackIcon, CloseIcon } from '@/components/icons';
import { BlurredPark, GlassButton, GlassScreen } from '@/components/glass';
import { Card, SportIcon, T } from '@/components/ui';
import { C, frost, R, TYPE } from '@/constants/theme';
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
  // floor the scale so a month that rounds to 0.0 never draws a full bar
  const max = Math.max(...months.map(metric), sport === 'swim' ? 500 : 5);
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
        <GlassButton label="Back" onPress={() => router.back()}>
          <BackIcon color={C.ink} />
        </GlassButton>
        <T w="heavy" style={{ fontSize: TYPE.stat }}>
          Workout details
        </T>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
        {SPORT_LIST.map((sp) => {
          const on = sp === sport;
          return (
            <Pressable key={sp} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setSport(sp)} style={[styles.tab, on && { backgroundColor: C.ink }]}>
              {on ? <View style={[styles.tabDot, { backgroundColor: SPORTS[sp].color }]} /> : null}
              <T w={on ? 'heavy' : 'bold'} style={{ fontSize: TYPE.body, color: on ? C.white : C.ink }}>
                {SPORTS[sp].label}
              </T>
            </Pressable>
          );
        })}
      </View>

      <Card style={{ padding: 16, borderRadius: R.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T w="heavy" style={{ fontSize: TYPE.heading }}>
            {meta.label === 'Cycle' ? 'Cycling' : meta.verb} progress
          </T>
          <T style={{ fontSize: TYPE.label, color: C.muted }}>Monthly</T>
        </View>
        <View style={styles.chart}>
          {months.map((m, i) => {
            const h = Math.max(10, (metric(m) / max) * 130);
            const on = i === picked;
            return (
              <Pressable key={m.label + i} accessibilityRole="button" accessibilityLabel={`${m.label}: ${unitVal(m)}`} onPress={() => setPicked(i)} style={styles.col}>
                {on && metric(m) > 0 ? (
                  <View style={styles.tip}>
                    <T w="heavy" style={{ fontSize: TYPE.micro }}>
                      {unitVal(m)}
                    </T>
                  </View>
                ) : null}
                <View style={[styles.barCol, { height: h, backgroundColor: on ? C.ink : i > picked ? C.lavender2 : C.line }]} />
                <T w={on ? 'heavy' : 'bold'} style={{ fontSize: TYPE.micro, color: on ? C.ink : C.muted, marginTop: 6 }}>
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
        <T w="heavy" style={{ fontSize: TYPE.heading }}>
          Workout schedule
        </T>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/plan', params: { sport } })} style={styles.plan}>
          <T w="heavy" style={{ fontSize: TYPE.label }}>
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
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  {p.title}
                </T>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                  {new Date(p.at).toLocaleString('en-US', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  {p.notifId ? ' · reminder on' : ''}
                </T>
              </View>
              <View style={[styles.tag, { backgroundColor: SPORTS[p.sport].soft }]}>
                <T w="heavy" style={{ fontSize: TYPE.micro, color: SPORTS[p.sport].ink }}>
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
          <T w="semi" style={{ fontSize: TYPE.body, color: C.muted }}>
            Nothing planned. Plan a workout and Stroll reminds you 10 minutes before.
          </T>
        </Card>
      )}

      <T w="heavy" style={{ fontSize: TYPE.heading }}>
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
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  {sessionTitle(x)}
                </T>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }} numberOfLines={1}>
                  {sessionLine(x)}
                </T>
              </View>
              <T w="heavy" style={{ fontSize: TYPE.body }}>
                {mmss(x.secs)}
              </T>
            </Pressable>
          ))}
        </View>
      ) : (
        <Card>
          <T w="semi" style={{ fontSize: TYPE.body, color: C.muted }}>
            No {meta.noun}s yet.
          </T>
        </Card>
      )}
    </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, ...frost, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 8 },
  tabDot: { width: 8, height: 8, borderRadius: R.pill },
  chart: { height: 176, marginTop: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  barCol: { width: '100%', borderRadius: R.pill },
  tip: { position: 'absolute', top: 0, backgroundColor: C.lime, borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 4, minWidth: 56, alignItems: 'center', zIndex: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14, backgroundColor: C.ink, borderRadius: R.pill, padding: 6 },
  pillT: { flex: 1, color: C.white, textAlign: 'center', fontSize: TYPE.label },
  pillGo: { width: 36, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  plan: { ...frost, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 8 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12, ...frost, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 10 },
  stripe: { width: 6, alignSelf: 'stretch', borderRadius: R.pill },
  tag: { borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 4 },
  icon: { width: 38, height: 38, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center' },
});
