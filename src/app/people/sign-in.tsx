import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, GlassButton, GlassScreen } from '@/components/glass';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { BigButton, Card, T } from '@/components/ui';
import { C, F, frost, R, TYPE } from '@/constants/theme';
import { useStroll } from '@/lib/store';
import * as S from '@/lib/social';
import { useSocial } from '@/lib/social-context';
import { PERSON_COLORS } from '@/lib/social-format';

type Step = 'email' | 'code' | 'profile';

/** Join Live together: email, a 6-digit code, then your first name, colour and age. */
export default function SignIn() {
  const insets = useSafeAreaInsets();
  const { state } = useStroll();
  const { userId, setProfile } = useSocial();
  const params = useLocalSearchParams<{ step?: string }>();
  const [step, setStep] = useState<Step>(userId || S.DEMO || params.step === 'profile' ? 'profile' : 'email');
  const [showCode, setShowCode] = useState(false);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState(state.name && state.name !== 'Athlete' ? state.name : '');
  const [color, setColor] = useState(PERSON_COLORS[0]);
  const [adult, setAdult] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<void>) => async () => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    }
  };
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.4} />}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, gap: 16 }} keyboardShouldPersistTaps="handled">
          <View style={styles.head}>
            <T w="heavy" style={{ fontSize: TYPE.title }}>
              {step === 'profile' ? 'How friends see you' : 'Join Live together'}
            </T>
            <GlassButton label="Close" onPress={() => router.back()} size={44}>
              <CloseIcon size={18} color={C.ink} />
            </GlassButton>
          </View>

          {step === 'email' ? (
            <>
              <T w="semi" style={styles.lead}>
                We’ll email you a sign-in link. No password, and your email is never shown to anyone.
              </T>
              <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={C.muted} keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={styles.input} accessibilityLabel="Email" />
              <BigButton label="Email me a sign-in link" loadingLabel="Sending" variant="dark" disabled={!emailOk} onPress={run(async () => {
                await S.sendCode(email);
                setStep('code');
              })} />
            </>
          ) : null}

          {step === 'code' ? (
            <>
              <Card style={{ gap: 6 }}>
                <T w="heavy" style={{ fontSize: TYPE.heading }}>
                  Check your email
                </T>
                <T w="semi" style={{ color: C.muted, lineHeight: 20 }}>
                  We sent a sign-in link to {email.trim()}. Open it on this phone and Stroll signs you in. It can take a minute to arrive.
                </T>
              </Card>
              {showCode ? (
                <>
                  <TextInput value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))} placeholder="Code from the email" placeholderTextColor={C.muted} keyboardType="number-pad" autoComplete="one-time-code" style={[styles.input, { letterSpacing: 6, fontSize: TYPE.stat }]} accessibilityLabel="Code" />
                  <BigButton label="Continue" loadingLabel="Checking" variant="dark" disabled={code.length < 6} onPress={run(async () => {
                await S.verifyCode(email, code);
                const p = await S.myProfile().catch(() => null);
                if (p) {
                  setProfile(p);
                  router.back();
                } else setStep('profile');
              })} />
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setShowCode(true)} style={{ alignSelf: 'center', padding: 8 }}>
                  <T style={{ color: C.purpleDeep }}>The email has a code instead</T>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" onPress={() => setStep('email')} style={{ alignSelf: 'center', padding: 8 }}>
                <T style={{ color: C.purpleDeep }}>Use a different email</T>
              </Pressable>
            </>
          ) : null}

          {step === 'profile' ? (
            <>
              <T w="semi" style={styles.lead}>
                Friends see your first name and a coloured dot. Nothing else about you is shared.
              </T>
              <TextInput value={name} onChangeText={(t) => setName(t.slice(0, 20))} placeholder="First name" placeholderTextColor={C.muted} autoCapitalize="words" style={styles.input} accessibilityLabel="First name" />
              <View style={styles.colors} accessibilityRole="radiogroup" accessibilityLabel="Your colour">
                {PERSON_COLORS.map((c) => (
                  <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: color === c }} accessibilityLabel={`Colour ${c}`} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]}>
                    {color === c ? <CheckIcon size={18} color={C.white} /> : null}
                  </Pressable>
                ))}
              </View>
              <Card style={{ gap: 10 }}>
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  Are you 18 or older?
                </T>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[true, false].map((v) => (
                    <Pressable key={String(v)} accessibilityRole="radio" accessibilityState={{ checked: adult === v }} onPress={() => setAdult(v)} style={[styles.chip, adult === v && { backgroundColor: C.ink }]}>
                      <T w="heavy" style={{ color: adult === v ? C.white : C.ink }}>
                        {v ? 'Yes' : 'No'}
                      </T>
                    </Pressable>
                  ))}
                </View>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, lineHeight: 17 }}>
                  Under 18, you can still see friends and walk in groups, but your own position is never shown to anyone.
                </T>
              </Card>
              <BigButton label="Start sharing with friends" loadingLabel="Saving" variant="purple" disabled={!name.trim() || adult === null} onPress={run(async () => {
                setProfile(await S.setProfile(name.trim(), color, adult === true));
                router.back();
              })} />
            </>
          ) : null}

          {error ? (
            <T w="semi" style={{ color: C.pink, textAlign: 'center' }} accessibilityLiveRegion="polite">
              {error}
            </T>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lead: { fontSize: TYPE.body, color: C.muted, lineHeight: 21 },
  input: { ...frost, height: 54, borderRadius: R.md, paddingHorizontal: 16, fontFamily: F.bold, fontSize: TYPE.heading, color: C.ink },
  colors: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  swatch: { width: 44, height: 44, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  swatchOn: { borderWidth: 3, borderColor: C.white },
  chip: { ...frost, borderRadius: R.pill, paddingHorizontal: 22, paddingVertical: 10 },
});
