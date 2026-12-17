import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { BackIcon, LinkIcon } from '@/components/icons';
import { BigButton, Card, T } from '@/components/ui';
import { C, F, frost, R, TYPE } from '@/constants/theme';
import { SPORTS } from '@/lib/game';
import * as S from '@/lib/social';
import { usePoll } from '@/lib/social-context';

/** Friends: invite by link or code (there is no search), your friends, and the people you blocked. */
export default function Friends() {
  const insets = useSafeAreaInsets();
  const friends = usePoll(S.myFriends, 30000, []);
  const blocks = usePoll(S.myBlocks, 60000, []);
  const [code, setCode] = useState('');
  const [note, setNote] = useState<string | null>(null);

  const invite = async () => {
    const c = await S.createInvite();
    await Share.share({ message: `Walk with me on Stroll. Open this link, or enter the code ${c} in Stroll › People › Friends:\n${S.inviteLink(c)}\nIt works for 24 hours.` });
  };
  const accept = async () => {
    setNote(null);
    try {
      const r = await S.acceptInvite(code);
      setCode('');
      setNote(r.kind === 'friend' ? `You and ${r.name} are now friends.` : `You joined “${r.name}”.`);
      friends.refresh();
      if (r.kind === 'group') router.push({ pathname: '/people/group/[id]', params: { id: r.group_id } });
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'That code didn’t work.');
    }
  };
  const manage = (f: S.Friend) =>
    Alert.alert(f.first_name, undefined, [
      { text: 'Remove friend', onPress: () => S.removeFriend(f.user_id).then(friends.refresh) },
      { text: 'Block', style: 'destructive', onPress: () => S.blockUser(f.user_id).then(() => (friends.refresh(), blocks.refresh())) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.6} />}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <GlassButton label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/people'))}>
            <BackIcon color={C.ink} />
          </GlassButton>
          <T w="heavy" style={{ fontSize: TYPE.title }}>
            Friends
          </T>
        </View>

        <Glass tone="purple" radius={R.lg} style={{ padding: 16, gap: 10 }}>
          <View style={styles.row}>
            <LinkIcon color={C.lime} />
            <T w="heavy" style={{ color: C.white, fontSize: TYPE.heading, flex: 1 }}>
              Invite a friend
            </T>
          </View>
          <T w="semi" style={{ color: C.lavender, lineHeight: 20 }}>
            Send a link. When they open it you become friends. Nobody can find you by searching.
          </T>
          <BigButton label="Share an invite link" variant="white" onPress={invite} />
        </Glass>

        <Card style={{ gap: 10 }}>
          <T w="heavy">Got a code?</T>
          <View style={styles.row}>
            <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))} placeholder="8-letter code" placeholderTextColor={C.muted} autoCapitalize="characters" style={styles.input} accessibilityLabel="Invite code" />
            <BigButton label="Add" variant="dark" disabled={code.length !== 8} onPress={accept} style={{ width: 84 }} />
          </View>
          {note ? (
            <T w="semi" style={{ color: C.purpleDeep }} accessibilityLiveRegion="polite">
              {note}
            </T>
          ) : null}
        </Card>

        <T w="heavy" style={{ fontSize: TYPE.heading, marginTop: 4 }}>
          Your friends
        </T>
        <Card style={{ paddingVertical: 4 }}>
          {(friends.data ?? []).map((f, i) => (
            <Pressable key={f.user_id} accessibilityRole="button" accessibilityHint="Remove or block" onPress={() => manage(f)} style={[styles.friend, i > 0 && styles.sep]}>
              <View style={[styles.ava, { backgroundColor: f.color }]}>
                <T w="heavy" style={{ color: C.white }}>
                  {f.first_name[0].toUpperCase()}
                </T>
              </View>
              <T w="heavy" style={{ flex: 1 }}>
                {f.first_name}
              </T>
              {f.live && f.sport ? (
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <T w="heavy" style={{ fontSize: TYPE.label, color: C.purpleInk }}>
                    {SPORTS[f.sport].verb}
                  </T>
                </View>
              ) : null}
            </Pressable>
          ))}
          {friends.data && !friends.data.length ? (
            <T w="semi" style={{ color: C.muted, paddingVertical: 12 }}>
              No friends yet. Share an invite link to add one.
            </T>
          ) : null}
        </Card>

        {(blocks.data ?? []).length ? (
          <>
            <T w="heavy" style={{ fontSize: TYPE.heading, marginTop: 4 }}>
              Blocked
            </T>
            <Card style={{ paddingVertical: 4 }}>
              {(blocks.data ?? []).map((b, i) => (
                <View key={b.user_id} style={[styles.friend, i > 0 && styles.sep]}>
                  <T w="heavy" style={{ flex: 1 }}>
                    {b.first_name}
                  </T>
                  <Pressable accessibilityRole="button" onPress={() => S.unblockUser(b.user_id).then(blocks.refresh)} hitSlop={8}>
                    <T w="heavy" style={{ color: C.purpleDeep }}>
                      Unblock
                    </T>
                  </Pressable>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { ...frost, flex: 1, minWidth: 0, height: 54, borderRadius: R.md, paddingHorizontal: 16, fontFamily: F.heavy, fontSize: TYPE.heading, letterSpacing: 3, color: C.ink },
  friend: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.8)' },
  ava: { width: 38, height: 38, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(123,108,246,0.14)', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 5 },
  liveDot: { width: 7, height: 7, borderRadius: R.pill, backgroundColor: C.pink },
});
