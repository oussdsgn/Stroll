import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { BlurredPark, Glass, GlassScreen } from '@/components/glass';
import { BigButton, T } from '@/components/ui';
import { C, R, TYPE } from '@/constants/theme';
import * as S from '@/lib/social';
import { useSocial } from '@/lib/social-context';

/** Opened by the emailed sign-in link (stroll://auth-callback?code=…): finishes signing in. */
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const { reload } = useSocial();
  const [error, setError] = useState<string | null>(params.error_description ?? (params.code ? null : 'This sign-in link is missing its code.'));

  useEffect(() => {
    if (!params.code) return;
    let on = true;
    S.completeSignIn(params.code)
      .then(async () => {
        await reload();
        const p = await S.myProfile().catch(() => null);
        if (!on) return;
        if (p) router.replace('/people');
        else router.replace({ pathname: '/people/sign-in', params: { step: 'profile' } });
      })
      .catch((e: Error) => on && setError(e.message));
    return () => {
      on = false;
    };
  }, [params.code, reload]);

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.4} />}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <Glass radius={R.lg} style={{ padding: 22, gap: 14, alignItems: 'center' }}>
          {error ? (
            <>
              <T w="heavy" style={{ fontSize: TYPE.heading, textAlign: 'center' }}>
                Couldn’t sign you in
              </T>
              <T w="semi" style={{ color: C.muted, textAlign: 'center' }}>
                {error}
              </T>
              <BigButton label="Try again" variant="purple" onPress={() => router.replace('/people/sign-in')} style={{ alignSelf: 'stretch' }} />
            </>
          ) : (
            <>
              <ActivityIndicator color={C.purple} />
              <T w="heavy">Signing you in…</T>
            </>
          )}
        </Glass>
      </View>
    </GlassScreen>
  );
}
