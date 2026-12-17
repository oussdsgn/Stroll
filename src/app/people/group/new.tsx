import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, GlassButton, GlassScreen } from '@/components/glass';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { BigButton, Card, T } from '@/components/ui';
import { C, F, frost, R, TYPE } from '@/constants/theme';
import * as S from '@/lib/social';
import { usePoll } from '@/lib/social-context';

const WHEN = { now: 'Now', hour: 'In 1 hour', tomorrow: 'Tomorrow 10:00' } as const;
const GOALS = [5000, 10000, 20000, 30000, null] as const;
const SPORT_LABEL: Record<S.LiveSport, string> = { walk: 'Walk', run: 'Run', cycle: 'Cycle' };

/** Start a group walk: name, sport, when, a shared goal and which friends to invite. */
export default function NewGroup() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ with?: string }>();
  const friends = usePoll(S.myFriends, 60000, []);
  const [name, setName] = useState('');
  const [sport, setSport] = useState<S.LiveSport>('walk');
  const [when, setWhen] = useState<keyof typeof WHEN>('now');
  const [goal, setGoal] = useState<number | null>(10000);
  const [picked, setPicked] = useState<Record<string, boolean>>(params.with ? { [params.with]: true } : {});
  const [error, setError] = useState<string | null>(null);
  const count = Object.values(picked).filter(Boolean).length;

  const create = async () => {
    setError(null);
    const start = new Date();
    if (when === 'hour') start.setHours(start.getHours() + 1);
    if (when === 'tomorrow') {
      start.setDate(start.getDate() + 1);
      start.setHours(10, 0, 0, 0);
    }
    try {
      const id = await S.createGroup(name.trim() || `${SPORT_LABEL[sport]} together`, sport, start, goal, Object.keys(picked).filter((k) => picked[k]));
      router.replace({ pathname: '/people/group/[id]', params: { id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t create the group.');
    }
  };

  const chip = (on: boolean, label: string, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={[styles.chip, on && { backgroundColor: C.ink }]}>
      <T w={on ? 'heavy' : 'bold'} style={{ fontSize: TYPE.body, color: on ? C.white : C.ink }}>
        {label}
      </T>
    </Pressable>
  );

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.8} />}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <T w="heavy" style={{ fontSize: TYPE.title }}>
            Walk together
          </T>
          <GlassButton label="Close" onPress={() => router.back()} size={44}>
            <CloseIcon size={18} color={C.ink} />
          </GlassButton>
        </View>

        <View>
          <T w="heavy" style={styles.label}>
            Name
          </T>
          <TextInput value={name} onChangeText={(t) => setName(t.slice(0, 40))} placeholder={`${SPORT_LABEL[sport]} together`} placeholderTextColor={C.muted} style={styles.input} accessibilityLabel="Group name" />
        </View>
        <View>
          <T w="heavy" style={styles.label}>
            Sport
          </T>
          <View style={styles.wrap}>{(['walk', 'run', 'cycle'] as const).map((s) => chip(sport === s, SPORT_LABEL[s], () => setSport(s)))}</View>
        </View>
        <View>
          <T w="heavy" style={styles.label}>
            When
          </T>
          <View style={styles.wrap}>{(Object.keys(WHEN) as (keyof typeof WHEN)[]).map((k) => chip(when === k, WHEN[k], () => setWhen(k)))}</View>
        </View>
        <View>
          <T w="heavy" style={styles.label}>
            Group goal
          </T>
          <View style={styles.wrap}>{GOALS.map((g) => chip(goal === g, g ? `${g / 1000} km` : 'No goal', () => setGoal(g)))}</View>
        </View>

        <Card style={{ paddingVertical: 4 }}>
          <View style={[styles.between, { paddingTop: 8, paddingBottom: 4 }]}>
            <T w="heavy">Invite friends</T>
            <T style={{ fontSize: TYPE.label, color: C.muted }}>{count} picked</T>
          </View>
          {(friends.data ?? []).map((f, i) => (
            <Pressable key={f.user_id} accessibilityRole="checkbox" accessibilityState={{ checked: !!picked[f.user_id] }} onPress={() => setPicked((p) => ({ ...p, [f.user_id]: !p[f.user_id] }))} style={[styles.friend, i > 0 && styles.sep]}>
              <View style={[styles.ava, { backgroundColor: f.color }]}>
                <T w="heavy" style={{ color: C.white }}>
                  {f.first_name[0].toUpperCase()}
                </T>
              </View>
              <T w="heavy" style={{ flex: 1 }}>
                {f.first_name}
              </T>
              <View style={[styles.box, picked[f.user_id] && { backgroundColor: C.purple, borderColor: C.purple }]}>{picked[f.user_id] ? <CheckIcon size={14} color={C.white} /> : null}</View>
            </Pressable>
          ))}
          {friends.data && !friends.data.length ? (
            <T w="semi" style={{ color: C.muted, paddingVertical: 10 }}>
              No friends yet. You can share an invite link once the group is made.
            </T>
          ) : null}
        </Card>

        {error ? <T style={{ color: C.pink }}>{error}</T> : null}
        <BigButton label={count ? `Create and invite ${count}` : 'Create group walk'} loadingLabel="Creating" variant="purple" onPress={create} />
        <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, textAlign: 'center' }}>
          You can share an invite link for anyone else from the group.
        </T>
      </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: TYPE.label, marginBottom: 8 },
  input: { ...frost, height: 50, borderRadius: R.md, paddingHorizontal: 16, fontFamily: F.bold, fontSize: TYPE.body, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { ...frost, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 9 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.8)' },
  ava: { width: 36, height: 36, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  box: { width: 26, height: 26, borderRadius: 9, borderWidth: 2, borderColor: 'rgba(23,23,43,0.25)', alignItems: 'center', justifyContent: 'center' },
});
