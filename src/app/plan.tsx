import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, GlassButton, GlassScreen } from '@/components/glass';
import { CloseIcon } from '@/components/icons';
import { BigButton, T } from '@/components/ui';
import { C, F, frost, R, TYPE } from '@/constants/theme';
import { SPORT_LIST, SPORTS, type Sport } from '@/lib/game';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

const TIMES = ['06:30', '07:00', '08:00', '12:30', '17:30', '18:30', '19:30'];
const SUGGEST: Record<Sport, string> = { walk: 'Park walk · 45 min', run: 'Easy run · 5 km', cycle: 'Ride · 15 km', swim: 'Pool swim · 40 laps' };

export default function PlanScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ sport?: Sport }>();
  const { addPlan, state } = useStroll();
  const now = useNow();
  const [sport, setSport] = useState<Sport>(params.sport && SPORTS[params.sport] ? params.sport : 'walk');
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(1);
  const [time, setTime] = useState('07:00');

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { i, label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }), date: d };
  });
  const at = (() => {
    const d = new Date(days[day].date);
    const [h, m] = time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return d.getTime();
  })();
  const past = at <= now;

  // The button shows its loading state while this Promise is pending.
  const save = async () => {
    if (past) return;
    await addPlan({ sport, at, title: title.trim() || SUGGEST[sport] });
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/workout', params: { sport } });
  };

  const chip = (on: boolean, label: string, onPress: () => void, key: string) => (
    <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={[styles.chip, on && { backgroundColor: C.ink }]}>
      <T w={on ? 'heavy' : 'bold'} style={{ fontSize: TYPE.body, color: on ? C.white : C.ink }}>
        {label}
      </T>
    </Pressable>
  );

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.85} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 16 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T w="heavy" style={{ fontSize: TYPE.stat }}>
          Plan a workout
        </T>
        <GlassButton label="Close" onPress={() => router.back()}>
          <CloseIcon size={18} color={C.ink} />
        </GlassButton>
      </View>

      <View style={styles.wrap}>{SPORT_LIST.map((sp) => chip(sp === sport, SPORTS[sp].label, () => setSport(sp), sp))}</View>

      <View style={{ gap: 6 }}>
        <T style={{ fontSize: TYPE.body }}>Name</T>
        <TextInput value={title} onChangeText={setTitle} placeholder={SUGGEST[sport]} placeholderTextColor="#9A9AB0" maxLength={40} style={styles.input} accessibilityLabel="Workout name" />
      </View>

      <View style={{ gap: 6 }}>
        <T style={{ fontSize: TYPE.body }}>Day</T>
        <View style={styles.wrap}>{days.map((d) => chip(d.i === day, d.label, () => setDay(d.i), `d${d.i}`))}</View>
      </View>
      <View style={{ gap: 6 }}>
        <T style={{ fontSize: TYPE.body }}>Time</T>
        <View style={styles.wrap}>{TIMES.map((t) => chip(t === time, t, () => setTime(t), t))}</View>
      </View>

      <T w="semi" style={{ fontSize: TYPE.label, color: past ? C.pink : C.muted }}>
        {past ? 'That time has already passed today. Pick a later time or another day.' : state.reminders ? 'Stroll will remind you 10 minutes before.' : 'Reminders are off in Profile, so this is saved without a reminder.'}
      </T>
      <BigButton label="Save plan" loadingLabel="Saving" variant="dark" onPress={save} disabled={past} />
    </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...frost, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 8 },
  input: { height: 50, borderRadius: R.md, ...frost, paddingHorizontal: 16, fontFamily: F.bold, fontSize: TYPE.body, color: C.ink },
});
