import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlameIcon, LockIcon, StepsIcon } from '@/components/icons';
import { Card, SectionHead, T, s } from '@/components/ui';
import { C, F, TAB_SPACE } from '@/constants/theme';
import { BADGES, bestStreak, blankState, fmt, km, level, levelTitle, totalSteps, type StrollState } from '@/lib/game';
import { healthStatus, openHealthSettings, requestHealthSteps, type HealthStatus } from '@/lib/health';
import { useStroll } from '@/lib/store';

type Adj = 'goal' | 'stride' | 'weight';
const LIMITS: Record<Adj, [number, number, number]> = { goal: [2000, 30000, 1000], stride: [0.4, 1.2, 0.05], weight: [30, 200, 1] };

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { state, update } = useStroll();
  const [name, setName] = useState(state.name);
  const [armed, setArmed] = useState(false);
  const L = level(state);
  const tot = totalSteps(state);
  const dist = km(state, tot);
  const got = BADGES.filter((b) => b.test(state)).length;

  const adjust = (k: Adj, dir: 1 | -1) =>
    update((st) => {
      const [lo, hi, step] = LIMITS[k];
      return { ...st, [k]: Math.min(hi, Math.max(lo, +(st[k] + dir * step).toFixed(2))) } as StrollState;
    });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingBottom: TAB_SPACE + insets.bottom }} keyboardShouldPersistTaps="handled">
      <View style={[styles.top, { paddingTop: insets.top + 24 }]}>
        <View style={styles.avatar}>
          <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 210, height: 210, marginLeft: -63, marginTop: -16 }} />
        </View>
        <View style={{ flex: 1 }}>
          <T display style={{ fontSize: 28, lineHeight: 32, color: '#fff' }} numberOfLines={1}>
            {state.name || 'Walker'}
          </T>
          <T style={{ color: '#E6F7DA', fontFamily: F.bodyBold }}>
            Level {L.L} · {levelTitle(L.L)}
          </T>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <Card style={styles.sum}>
          <Stat value={tot >= 100_000 ? `${(tot / 1000).toFixed(1)}k` : fmt(tot)} label="total steps" />
          <Stat value={dist.toFixed(dist < 100 ? 1 : 0)} label="km walked" border />
          <Stat value={`${bestStreak(state)} d`} label="best streak" />
        </Card>

        <SectionHead title="Badges" right={`${got} of ${BADGES.length}`} />
        <View style={styles.badges}>
          {BADGES.map((b) => {
            const ok = b.test(state);
            return (
              <View key={b.id} style={styles.badge} accessibilityLabel={`${b.name}${ok ? '' : ', locked'}`}>
                <View style={[styles.medal, ok ? { backgroundColor: b.color, borderColor: b.ring } : styles.medalLocked]}>
                  {!ok ? (
                    <LockIcon />
                  ) : b.label ? (
                    <T display style={{ color: '#fff', fontSize: 16 }}>
                      {b.label}
                    </T>
                  ) : b.id === 's3' ? (
                    <FlameIcon />
                  ) : (
                    <StepsIcon />
                  )}
                </View>
                <T style={{ fontFamily: F.bodyBlack, fontSize: 12, marginTop: 7, color: ok ? C.ink : C.muted }}>{b.name}</T>
              </View>
            );
          })}
        </View>

        {Platform.OS === 'android' ? <HealthConnectCard /> : null}

        <SectionHead title="Settings" />
        <Card style={{ paddingVertical: 4 }}>
          <View style={styles.setRow}>
            <T style={styles.setLabel}>Name</T>
            <TextInput
              value={name}
              onChangeText={setName}
              onEndEditing={() => update((st) => ({ ...st, name: name.trim().slice(0, 20) || 'Walker' }))}
              maxLength={20}
              style={styles.nameInput}
              accessibilityLabel="Your name"
            />
          </View>
          <Stepper label="Daily goal" value={`${fmt(state.goal)}`} onDown={() => adjust('goal', -1)} onUp={() => adjust('goal', 1)} />
          <Stepper label="Stride length" value={`${state.stride.toFixed(2)} m`} onDown={() => adjust('stride', -1)} onUp={() => adjust('stride', 1)} />
          <Stepper label="Body weight" value={`${state.weight} kg`} onDown={() => adjust('weight', -1)} onUp={() => adjust('weight', 1)} last />
        </Card>
        <T style={[s.small, { marginHorizontal: 6, lineHeight: 17 }]}>
          Distance uses your stride length. Calories use about 0.5 kcal per kg of body weight for every 1,000 steps. Your data stays on this phone.
        </T>
        <Card style={[s.row, { justifyContent: 'space-between' }]}>
          <T style={styles.setLabel}>Erase all walks and XP</T>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (!armed) return setArmed(true);
              update((st) => ({ ...blankState(), name: st.name, onboarded: true }));
              setArmed(false);
            }}>
            <T style={{ color: C.orangeInk, fontFamily: F.bodyBlack }}>{armed ? 'Tap again to erase' : 'Reset'}</T>
          </Pressable>
        </Card>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label, border }: { value: string; label: string; border?: boolean }) {
  return (
    <View style={[{ flex: 1, alignItems: 'center' }, border && { borderLeftWidth: 2, borderRightWidth: 2, borderColor: C.divider }]}>
      <T display style={{ fontSize: 21, lineHeight: 26 }}>
        {value}
      </T>
      <T style={s.small}>{label}</T>
    </View>
  );
}

function Stepper({ label, value, onDown, onUp, last }: { label: string; value: string; onDown: () => void; onUp: () => void; last?: boolean }) {
  return (
    <View style={[styles.setRow, last && { borderBottomWidth: 0 }]}>
      <T style={styles.setLabel}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Lower ${label.toLowerCase()}`} onPress={onDown} style={styles.stepBtn}>
          <T style={styles.stepTxt}>−</T>
        </Pressable>
        <T style={{ minWidth: 72, textAlign: 'center', fontFamily: F.bodyBlack }}>{value}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={`Raise ${label.toLowerCase()}`} onPress={onUp} style={styles.stepBtn}>
          <T style={styles.stepTxt}>+</T>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: C.green, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, paddingHorizontal: 20, paddingBottom: 64, flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: '#fff', backgroundColor: C.leaf, overflow: 'hidden' },
  sum: { flexDirection: 'row', marginTop: -44, paddingVertical: 14 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31.3%', backgroundColor: '#fff', borderRadius: 18, paddingVertical: 10, alignItems: 'center' },
  medal: { width: 48, height: 48, borderRadius: 24, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  medalLocked: { backgroundColor: '#E4EBE0', borderColor: '#E4EBE0' },
  setRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderColor: C.divider, gap: 10 },
  setLabel: { fontFamily: F.bodyBold, fontSize: 15 },
  nameInput: { width: 150, height: 40, borderRadius: 12, borderWidth: 2, borderColor: '#D3E5C7', paddingHorizontal: 10, fontFamily: F.bodyBold, textAlign: 'right', color: C.ink },
  stepBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: C.greenBg, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { color: C.deep, fontFamily: F.bodyBlack, fontSize: 18 },
  hcBtn: { backgroundColor: C.green, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 9 },
  hcBtnQuiet: { backgroundColor: C.greenBg },
});

const HEALTH_COPY: Record<HealthStatus, { text: string; action?: string }> = {
  granted: { text: 'Connected. Steps you walk without Stroll open count towards goals, streaks and XP.', action: 'Manage' },
  'not-granted': { text: 'Let Stroll read your daily steps so walking without the app open still counts.', action: 'Connect' },
  'needs-update': { text: 'Health Connect needs an update from the Play Store first.', action: 'Update' },
  unavailable: { text: 'Health Connect isn’t available on this phone, so only walks started in Stroll count.' },
};

/** Android: connect Health Connect for whole-day step history. */
function HealthConnectCard() {
  const { refreshHistory } = useStroll();
  const [status, setStatus] = useState<HealthStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      healthStatus().then((st) => live && setStatus(st));
      return () => {
        live = false;
      };
    }, []),
  );

  const act = async () => {
    if (status === 'granted') return openHealthSettings();
    if (status === 'needs-update') return Linking.openURL('market://details?id=com.google.android.apps.healthdata').catch(() => {});
    const ok = await requestHealthSteps();
    setStatus(ok ? 'granted' : await healthStatus());
    if (ok) refreshHistory();
  };

  if (!status) return null;
  const copy = HEALTH_COPY[status];
  return (
    <>
      <SectionHead title="Step history" right={status === 'granted' ? 'Health Connect · on' : 'Health Connect'} />
      <Card style={[s.row, { alignItems: 'center' }]}>
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 13, lineHeight: 18, color: C.muted }}>{copy.text}</T>
        </View>
        {copy.action ? (
          <Pressable accessibilityRole="button" onPress={act} style={[styles.hcBtn, status === 'granted' && styles.hcBtnQuiet]}>
            <T style={{ fontFamily: F.bodyBlack, color: status === 'granted' ? C.deep : '#fff' }}>{copy.action}</T>
          </Pressable>
        ) : null}
      </Card>
    </>
  );
}
