import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { Glass, GlassButton } from '@/components/glass';
import { ChevronDownIcon, UserPlusIcon } from '@/components/icons';
import { PeopleMap, type MapPerson } from '@/components/people-map';
import { BigButton, T } from '@/components/ui';
import { C, frost, R, TYPE } from '@/constants/theme';
import { SPORTS } from '@/lib/game';
import * as S from '@/lib/social';
import { usePoll, useSocial } from '@/lib/social-context';
import { km } from '@/lib/social-format';
import { useStroll } from '@/lib/store';

/** A group walk: everyone's dot on one map, the shared goal, and starting your part of it. */
export default function GroupScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { live, startWorkout } = useStroll();
  const { setNextGroup } = useSocial();
  const g = usePoll(() => S.groupDetail(id), 5000, [id]);
  const d = g.data;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));
  const meIn = d?.members.some((m) => m.me);
  const going = d?.members.filter((m) => m.live).length ?? 0;
  const pct = d?.goal_m ? Math.min(1, d.total_m / d.goal_m) : 0;

  const people: MapPerson[] = (d?.members ?? [])
    .filter((m) => m.lat != null && m.lon != null)
    .map((m) => ({ id: m.user_id, initial: m.me ? 'You' : m.first_name[0].toUpperCase(), color: m.me ? C.lime : m.color, textColor: m.me ? C.ink : undefined, pos: [m.lat!, m.lon!], trail: m.trail }));

  const invite = async () => {
    const code = await S.createInvite(id);
    await Share.share({ message: `Join my group walk “${d?.name}” on Stroll. Open this link, or enter the code ${code} in Stroll › People › Friends:\n${S.inviteLink(code)}` });
  };
  const start = async () => {
    if (!d) return;
    setNextGroup(d.id);
    await startWorkout(d.sport);
    router.push('/live');
  };
  const leave = () =>
    Alert.alert(d?.mine ? 'End this group walk?' : 'Leave this group walk?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: d?.mine ? 'End it' : 'Leave', style: 'destructive', onPress: () => (d?.mine ? S.endGroup(id) : S.leaveGroup(id)).then(back) },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: C.mapBg }}>
      <PeopleMap people={people} creditTop={insets.top + 80} fitPadding={{ top: 140, right: 50, bottom: 380, left: 50 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.top, { top: insets.top + 12 }]}>
        <GlassButton label="Back" onPress={back}>
          <ChevronDownIcon color={C.ink} />
        </GlassButton>
        <Glass radius={R.md} style={{ flex: 1, paddingHorizontal: 14, paddingVertical: 8 }}>
          <T w="heavy" numberOfLines={1}>
            {d?.name ?? 'Group walk'}
          </T>
          <T style={{ fontSize: TYPE.label, color: C.muted }}>
            {d ? `${going} ${SPORTS[d.sport].verb.toLowerCase()} now · ${d.members.length} in the group` : g.error ?? 'Loading…'}
          </T>
        </Glass>
        <GlassButton label="Invite people" onPress={invite}>
          <UserPlusIcon color={C.ink} />
        </GlassButton>
      </View>

      <Glass tone="sheet" radius={R.sheet} style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        {d?.goal_m ? (
          <View style={styles.row}>
            <Svg width={80} height={80} viewBox="0 0 80 80" accessibilityLabel={`${Math.round(pct * 100)} percent of the group goal`}>
              <Circle cx={40} cy={40} r={32} fill="none" stroke="rgba(23,23,43,0.08)" strokeWidth={10} />
              <Circle cx={40} cy={40} r={32} fill="none" stroke={C.purple} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${pct * 201} 201`} transform="rotate(-90 40 40)" />
            </Svg>
            <View style={{ flex: 1 }}>
              <T style={{ color: C.muted }}>Together so far</T>
              <T w="heavy" style={{ fontSize: TYPE.title }}>
                {(d.total_m / 1000).toFixed(1)} <T style={{ fontSize: TYPE.body, color: C.muted }}>/ {d.goal_m / 1000} km</T>
              </T>
            </View>
          </View>
        ) : d ? (
          <T w="heavy" style={{ fontSize: TYPE.title }}>
            {km(d.total_m)} together
          </T>
        ) : null}

        <View style={styles.grid}>
          {(d?.members ?? []).map((m) => (
            <View key={m.user_id} style={styles.member}>
              <View style={[styles.ava, { backgroundColor: m.me ? C.lime : m.color }]}>
                <T w="heavy" style={{ color: m.me ? C.ink : C.white, fontSize: m.me ? TYPE.micro : TYPE.label }}>
                  {m.me ? 'You' : m.first_name[0].toUpperCase()}
                </T>
              </View>
              <T w="heavy" style={{ flex: 1 }} numberOfLines={1}>
                {m.me ? 'You' : m.first_name}
              </T>
              <T w="heavy">{(m.meters / 1000).toFixed(1)} km</T>
            </View>
          ))}
        </View>

        {d && !meIn ? (
          <BigButton label="Join this group walk" loadingLabel="Joining" variant="purple" onPress={() => S.joinGroup(id).then(g.refresh)} />
        ) : live ? (
          <BigButton label="Back to my workout" variant="dark" onPress={() => router.push('/live')} />
        ) : d ? (
          <BigButton label={`Start my ${SPORTS[d.sport].noun}`} variant="purple" onPress={start} />
        ) : null}
        {d && meIn ? (
          <Pressable accessibilityRole="button" onPress={leave} style={{ alignSelf: 'center', padding: 6 }}>
            <T w="heavy" style={{ color: C.pink }}>
              {d.mine ? 'End group walk' : 'Leave group'}
            </T>
          </Pressable>
        ) : null}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: 20, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  member: { ...frost, width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: R.md, paddingHorizontal: 10, paddingVertical: 8 },
  ava: { width: 30, height: 30, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
});
