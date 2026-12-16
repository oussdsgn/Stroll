import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowIcon, StepsIcon } from '@/components/icons';
import { BigButton, T } from '@/components/ui';
import { BlurredPark, GlassScreen } from '@/components/glass';
import { C, F, G, R, TYPE } from '@/constants/theme';
import { useStroll } from '@/lib/store';

function Tile({ v, bg, tag, tagBg, tilt, children }: { v: SharedValue<number>; bg: string; tag: string; tagBg: string; tilt: number; children: ReactNode }) {
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${tilt}deg` }, { translateY: -8 * v.get() }] }));
  return (
    <Animated.View style={[styles.tile, { backgroundColor: bg }, a]}>
      <View style={[styles.tag, { backgroundColor: tagBg }]}>
        <T w="heavy" style={{ color: C.white, fontSize: TYPE.label }}>
          {tag}
        </T>
      </View>
      {children}
    </Animated.View>
  );
}

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { update, requestStepPermission } = useStroll();
  const [name, setName] = useState('');
  const v0 = useSharedValue(0);
  const v1 = useSharedValue(0);
  const v2 = useSharedValue(0);
  const v3 = useSharedValue(0);
  useEffect(() => {
    [v0, v1, v2, v3].forEach((v, i) => v.set(withDelay(i * 350, withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true))));
  }, [v0, v1, v2, v3]);

  const start = async () => {
    await requestStepPermission();
    update((s) => ({ ...s, name: name.trim().slice(0, 20) || 'Athlete', onboarded: true }));
    router.replace('/');
  };

  return (
    <GlassScreen bg={C.purple} backdrop={<><BlurredPark shift={0.3} /><View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(110,94,240,0.72)' }} /></>}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.mark}>
            <StepsIcon size={18} color={C.ink} />
          </View>
          <T w="heavy" style={{ color: C.white, fontSize: TYPE.stat }}>
            Stroll
          </T>
        </View>

        <View style={styles.grid}>
          <Tile v={v0} bg={C.lime} tag="Walk" tagBg={C.ink} tilt={-2}>
            <Image source={require('@/assets/images/stroll/walker-body.webp')} style={{ position: 'absolute', right: 18, bottom: 0, width: 76, height: 138 }} />
            <Image source={require('@/assets/images/stroll/walker-leg-back.webp')} style={{ position: 'absolute', right: 18, bottom: 0, width: 76, height: 138 }} />
            <Image source={require('@/assets/images/stroll/walker-leg-front.webp')} style={{ position: 'absolute', right: 18, bottom: 0, width: 76, height: 138 }} />
          </Tile>
          <Tile v={v1} bg={C.lavender} tag="Run" tagBg={C.purple} tilt={2}>
            <Image source={require('@/assets/images/stroll/runner.webp')} contentFit="contain" style={{ position: 'absolute', right: 10, bottom: 6, width: 100, height: 132 }} />
          </Tile>
          <Tile v={v2} bg={C.orangeSoft} tag="Cycle" tagBg={C.orange} tilt={2}>
            <Image source={require('@/assets/images/stroll/cyclist.webp')} contentFit="contain" style={{ position: 'absolute', right: 0, bottom: 6, width: 124, height: 124 }} />
          </Tile>
          <Tile v={v3} bg={C.skySoft} tag="Swim" tagBg={C.sky} tilt={-2}>
            <Image source={require('@/assets/images/stroll/swimmer.webp')} contentFit="contain" style={{ position: 'absolute', right: -8, bottom: 22, width: 160, height: 82 }} />
          </Tile>
        </View>

        <View style={{ gap: 8, marginTop: 4 }}>
          <T w="heavy" style={{ color: C.white, fontSize: TYPE.title, lineHeight: 32, textAlign: 'center' }}>
            Walk, run, ride, swim.{'\n'}Every move counts.
          </T>
          <T w="semi" style={{ color: C.lavender, fontSize: TYPE.body, lineHeight: 21, textAlign: 'center' }}>
            One app for every sport, with daily challenges, streaks and badges.
          </T>
        </View>

        <View style={{ gap: 10, marginTop: 4 }}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="What should we call you?"
            placeholderTextColor="#C9C1FF"
            maxLength={20}
            autoComplete="given-name"
            returnKeyType="go"
            onSubmitEditing={start}
            accessibilityLabel="Your first name"
            style={styles.input}
          />
          <BigButton label="Get started" onPress={start} icon={<ArrowIcon color={C.ink} />} />
          <T w="semi" style={{ color: C.lavender, fontSize: TYPE.label, textAlign: 'center', lineHeight: 17 }}>
            Stroll will ask for your step counter, location (for routes) and Health Connect (steps and heart rate).
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  mark: { width: 32, height: 32, borderRadius: R.sm, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  tile: { width: '47.5%', height: 168, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: G.rimSoft },
  tag: { position: 'absolute', left: 12, top: 12, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4, zIndex: 2 },
  input: { height: 54, borderRadius: R.pill, backgroundColor: 'rgba(255,255,255,.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', paddingHorizontal: 20, fontFamily: F.bold, fontSize: TYPE.body, color: C.white },
});
