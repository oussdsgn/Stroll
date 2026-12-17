import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { ArrowIcon, BackIcon, EyeOffIcon, LockIcon } from '@/components/icons';
import { Card, T, Toggle } from '@/components/ui';
import { C, frost, R, TYPE } from '@/constants/theme';
import * as S from '@/lib/social';
import { useSocial } from '@/lib/social-context';

/** Sharing and privacy for Live together. Every switch is enforced by the server, not just the app. */
export default function Privacy() {
  const insets = useSafeAreaInsets();
  const { profile, setProfile, reload } = useSocial();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));

  if (!profile) {
    return (
      <GlassScreen backdrop={<BlurredPark shift={0.2} />}>
        <View style={{ padding: 20, paddingTop: insets.top + 12 }}>
          <GlassButton label="Back" onPress={back}>
            <BackIcon color={C.ink} />
          </GlassButton>
          <T w="semi" style={{ marginTop: 20, color: C.muted }}>
            Join Live together first. Until then nothing about you is shared.
          </T>
        </View>
      </GlassScreen>
    );
  }
  const set = (patch: Partial<S.Profile>) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    S.setPrivacy(next).then(setProfile).catch(() => reload());
  };
  const signOut = () => S.signOut().then(reload).then(back);
  const deleteAccount = () =>
    Alert.alert('Delete your Live together account?', 'Your friends, groups and area history are removed for good. Your workouts on this phone stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => S.deleteAccount().then(reload).then(back) },
    ]);

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.2} />}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 10 }}>
        <View style={styles.head}>
          <GlassButton label="Back" onPress={back}>
            <BackIcon color={C.ink} />
          </GlassButton>
          <T w="heavy" style={{ fontSize: TYPE.title }}>
            Sharing and privacy
          </T>
        </View>

        <Glass tone="purple" radius={R.lg} style={[styles.row, { padding: 16 }]}>
          <EyeOffIcon size={24} color={C.lime} />
          <View style={{ flex: 1 }}>
            <T w="heavy" style={{ color: C.white, fontSize: TYPE.heading }}>
              Go invisible
            </T>
            <T w="semi" style={{ color: C.lavender, fontSize: TYPE.label }}>
              Nobody sees you, not even friends. Your workouts still save.
            </T>
          </View>
          <Toggle value={profile.invisible} onChange={(v) => set({ invisible: v })} label="Go invisible" />
        </Glass>

        <T w="heavy" style={styles.h}>
          During a workout
        </T>
        <Card style={{ paddingVertical: 2 }}>
          <Row title="Friends see where you are" sub={profile.adult ? 'Your live dot and route' : 'Off for under-18s'}>
            <Toggle value={profile.adult && profile.share_friends} onChange={(v) => set({ share_friends: v })} label="Friends see where you are" disabled={!profile.adult || profile.invisible} />
          </Row>
          <Row title="Count me in area activity" sub="Anonymous: you only add 1 to an area’s count" sep>
            <Toggle value={profile.count_in_areas} onChange={(v) => set({ count_in_areas: v })} label="Count me in area activity" disabled={profile.invisible} />
          </Row>
          <Row title="Show my name on leaderboards" sub="Your first name on an area’s monthly top list" sep>
            <Toggle value={profile.show_on_boards} onChange={(v) => set({ show_on_boards: v })} label="Show my name on leaderboards" />
          </Row>
        </Card>

        <T w="heavy" style={styles.h}>
          Always on
        </T>
        <Card style={{ paddingVertical: 2 }}>
          <Row title="Hide where routes start and end" sub="Friends never see your home or where you stop">
            <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="radiogroup">
              {([200, 500] as const).map((m) => (
                <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: profile.hide_m === m }} onPress={() => set({ hide_m: m })} style={[styles.chip, profile.hide_m === m && { backgroundColor: C.ink }]}>
                  <T w="heavy" style={{ fontSize: TYPE.label, color: profile.hide_m === m ? C.white : C.ink }}>
                    {m} m
                  </T>
                </Pressable>
              ))}
            </View>
          </Row>
          <Row title="Only while you work out" sub="Your location is never shared outside a workout, and a workout’s route is deleted when it ends." sep icon={<LockIcon size={18} color={C.purpleDeep} />} />
        </Card>

        <T w="heavy" style={styles.h}>
          People
        </T>
        <Card style={{ paddingVertical: 2 }}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/people/friends')}>
            <Row title="Friends and blocked people" sub="Only people you send an invite link to can add you">
              <ArrowIcon size={18} color={C.ink} />
            </Row>
          </Pressable>
        </Card>

        <T w="heavy" style={styles.h}>
          Account
        </T>
        <Card style={{ paddingVertical: 2 }}>
          <Pressable accessibilityRole="button" onPress={signOut}>
            <Row title="Sign out" sub="Stop sharing on this phone" />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={deleteAccount}>
            <Row title="Delete my Live together account" sub="Removes your profile, friends and history" sep danger />
          </Pressable>
        </Card>
      </ScrollView>
    </GlassScreen>
  );
}

function Row({ title, sub, children, sep, icon, danger }: { title: string; sub: string; children?: React.ReactNode; sep?: boolean; icon?: React.ReactNode; danger?: boolean }) {
  return (
    <View style={[styles.row, styles.item, sep && styles.sep]}>
      {icon}
      <View style={{ flex: 1 }}>
        <T w="heavy" style={{ fontSize: TYPE.body, color: danger ? C.pink : C.ink }}>
          {title}
        </T>
        <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, lineHeight: 17 }}>
          {sub}
        </T>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { paddingVertical: 11 },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.8)' },
  h: { fontSize: TYPE.label, color: C.muted, marginTop: 6, marginLeft: 4 },
  chip: { ...frost, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 6 },
});
