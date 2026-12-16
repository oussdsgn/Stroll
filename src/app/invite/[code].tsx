import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, Glass, GlassScreen } from '@/components/glass';
import { PeopleIcon } from '@/components/icons';
import { BigButton, T } from '@/components/ui';
import { C, R, TYPE } from '@/constants/theme';
import * as S from '@/lib/social';
import { useSocial } from '@/lib/social-context';

/** Opened from an invite link (stroll://invite/CODE). Nothing happens until you tap Accept. */
export default function Invite() {
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { available, profile } = useSocial();
  const [done, setDone] = useState<S.InviteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accept = async () => {
    setError(null);
    try {
      setDone(await S.acceptInvite(code));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This invite didn’t work.');
    }
  };
  const next = () => {
    if (done?.kind === 'group') router.replace({ pathname: '/people/group/[id]', params: { id: done.group_id } });
    else router.replace('/people');
  };

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.5} />}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20, paddingTop: insets.top }}>
        <Glass radius={R.lg} style={{ padding: 22, gap: 12, alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, borderRadius: R.pill, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' }}>
            <PeopleIcon size={30} color={C.white} />
          </View>
          <T w="heavy" style={{ fontSize: TYPE.title, textAlign: 'center' }}>
            {done ? (done.kind === 'friend' ? `You and ${done.name} are friends` : `You joined “${done.name}”`) : 'You’ve been invited'}
          </T>
          <T w="semi" style={{ color: C.muted, textAlign: 'center', lineHeight: 21 }}>
            {done
              ? done.kind === 'friend'
                ? 'You’ll see each other on the map while you work out.'
                : 'Start your part of the walk from the group.'
              : !available
                ? 'Live together isn’t set up in this build.'
                : profile
                  ? 'Accept to see each other on the map during workouts. You can remove or block them at any time.'
                  : 'Join Live together first, then accept the invite.'}
          </T>
          {error ? <T style={{ color: C.pink, textAlign: 'center' }}>{error}</T> : null}
          {done ? (
            <BigButton label="Continue" variant="purple" onPress={next} style={{ alignSelf: 'stretch' }} />
          ) : available && profile ? (
            <BigButton label="Accept invite" loadingLabel="Accepting" variant="purple" onPress={accept} style={{ alignSelf: 'stretch' }} />
          ) : available ? (
            <BigButton label="Join Live together" variant="purple" onPress={() => router.push('/people/sign-in')} style={{ alignSelf: 'stretch' }} />
          ) : null}
          <BigButton label={done ? 'Done' : 'Not now'} variant="white" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
        </Glass>
      </View>
    </GlassScreen>
  );
}
