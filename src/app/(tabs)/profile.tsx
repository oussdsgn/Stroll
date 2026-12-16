import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeartIcon, UserIcon } from '@/components/icons';
import { usePending } from '@/components/use-pending';
import { IconTile, Pill, SectionHead, T, Toggle } from '@/components/ui';
import { BlurredPark, GlassScreen } from '@/components/glass';
import { C, F, frost, G, R, shadow, TAB_SPACE, TYPE } from '@/constants/theme';
import { blankState, fmt, level, levelTitle, totalSteps, type StrollState } from '@/lib/game';
import { healthStatus, openHealthSettings, requestHealthSteps, type HealthStatus } from '@/lib/health';
import { useStroll } from '@/lib/store';

type Adj = 'goal' | 'stride' | 'weight';
const LIMITS: Record<Adj, [number, number, number]> = { goal: [2000, 30000, 1000], stride: [0.4, 1.2, 0.05], weight: [30, 200, 1] };

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { state, update, refreshHistory } = useStroll();
  const [name, setName] = useState(state.name);
  const [armed, setArmed] = useState(false);
  const [hc, setHc] = useState<HealthStatus | null>(null);
  const L = level(state);
  const km = state.sessions.reduce((a, x) => a + x.meters, 0) / 1000 + (totalSteps(state) - state.sessions.reduce((a, x) => a + x.steps, 0)) * state.stride / 1000;

  useFocusEffect(
    useCallback(() => {
      let on = true;
      if (Platform.OS === 'android') healthStatus().then((x) => on && setHc(x));
      return () => {
        on = false;
      };
    }, []),
  );

  const adjust = (k: Adj, dir: 1 | -1) =>
    update((st) => {
      const [lo, hi, step] = LIMITS[k];
      return { ...st, [k]: Math.min(hi, Math.max(lo, +(st[k] + dir * step).toFixed(2))) } as StrollState;
    });
  const hcAction = async () => {
    if (hc === 'granted') return openHealthSettings();
    if (hc === 'needs-update') return Linking.openURL('market://details?id=com.google.android.apps.healthdata').catch(() => {});
    const ok = await requestHealthSteps();
    setHc(ok ? 'granted' : await healthStatus());
    if (ok) refreshHistory();
  };
  const [hcBusy, hcPress] = usePending(hcAction);

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.5} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: TAB_SPACE + insets.bottom + 8 }} keyboardShouldPersistTaps="handled">
      <View style={[styles.top, { paddingTop: insets.top + 24 }]}>
        <View style={styles.avatar}>
          <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 220, height: 220, marginLeft: -70, marginTop: -20 }} />
        </View>
        <View style={{ flex: 1 }}>
          <T w="heavy" style={{ color: C.white, fontSize: TYPE.title }} numberOfLines={1}>
            {state.name || 'Athlete'}
          </T>
          <T style={{ color: C.lavender, fontSize: TYPE.body }}>
            Level {L.L} · {levelTitle(L.L)}
          </T>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: -44, gap: 12 }}>
        <View style={styles.stats}>
          <Stat v={totalSteps(state) >= 100_000 ? `${(totalSteps(state) / 1000).toFixed(1)}k` : fmt(totalSteps(state))} l="total steps" />
          <Stat v={`${km.toFixed(km < 100 ? 1 : 0)} km`} l="moved" border />
          <Stat v={String(state.sessions.length)} l="workouts" />
        </View>

        <SectionHead title="Account" />
        <View style={styles.card}>
          <View style={[styles.line, Platform.OS === 'android' && styles.lineBorder]}>
            <IconTile bg={G.frostHi} size={36} radius={R.sm}>
              <UserIcon size={18} color={C.ink} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <T w="heavy" style={{ fontSize: TYPE.body }}>
                Saved on this phone
              </T>
              <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, lineHeight: 17 }}>
                Sign in with Google or Apple to sync across devices is coming in a later update.
              </T>
            </View>
          </View>
          {Platform.OS === 'android' && hc ? (
            <View style={styles.line}>
              <IconTile bg={C.pinkSoft} size={36} radius={R.sm}>
                <HeartIcon size={18} color={C.pink} />
              </IconTile>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  Health Connect
                </T>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                  {hc === 'granted' ? 'Steps and heart rate' : hc === 'unavailable' ? 'Not available on this phone' : hc === 'needs-update' ? 'Needs an update from the Play Store' : 'Read your daily steps and heart rate'}
                </T>
              </View>
              {hc !== 'unavailable' ? (
                <Pressable accessibilityRole="button" accessibilityState={{ busy: hcBusy }} disabled={hcBusy} onPress={hcPress} hitSlop={6}>
                  {hcBusy ? (
                    <Pill label="Connecting…" bg={C.ink} color={C.white} />
                  ) : hc === 'granted' ? (
                    <Pill label="Connected" bg={C.lavender} color={C.purpleInk} />
                  ) : (
                    <Pill label={hc === 'needs-update' ? 'Update' : 'Connect'} bg={C.ink} color={C.white} />
                  )}
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        <SectionHead title="Settings" />
        <View style={styles.card}>
          <View style={[styles.line, styles.lineBorder]}>
            <T style={styles.label}>Name</T>
            <TextInput value={name} onChangeText={setName} onEndEditing={() => update((st) => ({ ...st, name: name.trim().slice(0, 20) || 'Athlete' }))} maxLength={20} style={styles.input} accessibilityLabel="Your name" />
          </View>
          <Stepper label="Daily step goal" value={fmt(state.goal)} onDown={() => adjust('goal', -1)} onUp={() => adjust('goal', 1)} />
          <View style={[styles.line, styles.lineBorder]}>
            <View style={{ flex: 1 }}>
              <T style={styles.label}>Workout reminders</T>
              <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                10 minutes before a planned workout
              </T>
            </View>
            <Toggle value={state.reminders} onChange={(v) => update((st) => ({ ...st, reminders: v }))} label="Workout reminders" disabled={Platform.OS === 'web'} />
          </View>
          <View style={[styles.line, styles.lineBorder]}>
            <View style={{ flex: 1 }}>
              <T style={styles.label}>Record routes with GPS</T>
              <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                Walks, runs and rides
              </T>
            </View>
            <Toggle value={state.routes} onChange={(v) => update((st) => ({ ...st, routes: v }))} label="Record routes with GPS" />
          </View>
          <View style={[styles.line, styles.lineBorder]}>
            <T style={[styles.label, { flex: 1 }]}>Pool length</T>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[25, 33, 50].map((m) => (
                <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: state.poolM === m }} onPress={() => update((st) => ({ ...st, poolM: m }))} style={[styles.chip, state.poolM === m && { backgroundColor: C.ink }]}>
                  <T w="heavy" style={{ fontSize: TYPE.label, color: state.poolM === m ? C.white : C.ink }}>
                    {m} m
                  </T>
                </Pressable>
              ))}
            </View>
          </View>
          <Stepper label="Stride length" value={`${state.stride.toFixed(2)} m`} onDown={() => adjust('stride', -1)} onUp={() => adjust('stride', 1)} />
          <Stepper label="Body weight" value={`${state.weight} kg`} onDown={() => adjust('weight', -1)} onUp={() => adjust('weight', 1)} last />
        </View>
        <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, lineHeight: 17, marginHorizontal: 4 }}>
          Calories use your body weight and the effort of each sport. Distance for walks without GPS uses your stride length.
        </T>
        <View style={[styles.card, styles.line]}>
          <T style={[styles.label, { flex: 1 }]}>Erase all workouts and XP</T>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (!armed) return setArmed(true);
              update((st) => ({ ...blankState(), name: st.name, onboarded: true }));
              setArmed(false);
            }}>
            <T w="heavy" style={{ color: C.pink }}>
              {armed ? 'Tap again to erase' : 'Reset'}
            </T>
          </Pressable>
        </View>
      </View>
    </ScrollView>
    </GlassScreen>
  );
}

function Stat({ v, l, border }: { v: string; l: string; border?: boolean }) {
  return (
    <View style={[{ flex: 1, alignItems: 'center' }, border && { borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: C.line }]}>
      <T w="heavy" style={{ fontSize: TYPE.stat }}>
        {v}
      </T>
      <T style={{ fontSize: TYPE.micro, color: C.muted }}>{l}</T>
    </View>
  );
}

function Stepper({ label, value, onDown, onUp, last }: { label: string; value: string; onDown: () => void; onUp: () => void; last?: boolean }) {
  return (
    <View style={[styles.line, !last && styles.lineBorder]}>
      <T style={[styles.label, { flex: 1 }]}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Lower ${label.toLowerCase()}`} onPress={onDown} style={styles.step}>
          <T w="heavy" style={{ fontSize: TYPE.heading, color: C.purpleDeep }}>
            −
          </T>
        </Pressable>
        <T w="heavy" style={{ minWidth: 70, textAlign: 'center' }}>
          {value}
        </T>
        <Pressable accessibilityRole="button" accessibilityLabel={`Raise ${label.toLowerCase()}`} onPress={onUp} style={styles.step}>
          <T w="heavy" style={{ fontSize: TYPE.heading, color: C.purpleDeep }}>
            +
          </T>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: C.purple, borderBottomLeftRadius: R.sheet, borderBottomRightRadius: R.sheet, paddingHorizontal: 20, paddingBottom: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 80, height: 80, borderRadius: R.pill, borderWidth: 4, borderColor: C.white, backgroundColor: C.lime, overflow: 'hidden' },
  stats: { flexDirection: 'row', backgroundColor: G.frostHi, borderWidth: 1, borderColor: C.white, borderRadius: R.lg, paddingVertical: 14, paddingHorizontal: 6, ...shadow },
  card: { ...frost, borderRadius: R.lg, paddingHorizontal: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  lineBorder: { borderBottomWidth: 1.5, borderColor: C.line },
  label: { fontSize: TYPE.body },
  input: { width: 150, height: 40, borderRadius: R.sm, backgroundColor: G.frostHi, paddingHorizontal: 12, fontFamily: F.bold, textAlign: 'right', color: C.ink, marginLeft: 'auto' },
  chip: { backgroundColor: G.frost, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 6 },
  step: { width: 36, height: 36, borderRadius: R.sm, backgroundColor: 'rgba(238,235,255,0.85)', alignItems: 'center', justifyContent: 'center' },
});
