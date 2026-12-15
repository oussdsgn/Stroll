import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowIcon, StepsIcon } from '@/components/icons';
import { BigButton, Pill, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { useStroll } from '@/lib/store';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { update, requestStepPermission } = useStroll();
  const [name, setName] = useState('');

  const hop = useSharedValue(0);
  useEffect(() => {
    hop.set(withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [hop]);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * hop.get() }] }));

  const start = async () => {
    // Ask for step-counter access up front so the first walk counts real steps.
    await requestStepPermission();
    update((s) => ({ ...s, name: name.trim().slice(0, 20) || 'Walker', onboarded: true }));
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={[styles.top, { height: 400 + insets.top }]}>
          <View style={[styles.brand, { top: insets.top + 14 }]}>
            <View style={styles.brandMark}>
              <StepsIcon size={18} color={C.ink} />
            </View>
            <T display style={{ fontSize: 22 }}>
              Stroll
            </T>
          </View>
          <Animated.View style={[styles.hero, hopStyle]}>
            <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 320, height: 320 }} accessibilityLabel="The Stroll walker jumping for joy" />
          </Animated.View>
        </View>

        <View style={styles.body}>
          <T display style={{ fontSize: 34, lineHeight: 38 }}>
            Every step is a{'\n'}
            <T display style={{ fontSize: 34, color: C.green }}>
              little adventure
            </T>
          </T>
          <T style={{ fontSize: 15, lineHeight: 22, color: C.muted }}>Finish daily quests, keep your streak going and unlock badges just by walking.</T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pill label="Daily quests" bg={C.sunBg} color={C.sunInk} />
            <Pill label="Streaks" bg={C.orangeBg} color={C.orangeInk} />
            <Pill label="Badges" bg={C.blueBg} color={C.blueInk} />
          </View>
          <View>
            <T style={{ fontFamily: F.bodyBlack, fontSize: 13, marginBottom: 6 }}>What should we call you?</T>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your first name"
              placeholderTextColor="#8A9B8E"
              maxLength={20}
              autoComplete="given-name"
              returnKeyType="go"
              onSubmitEditing={start}
              style={styles.input}
              accessibilityLabel="Your first name"
            />
          </View>
          <BigButton label="Get started" onPress={start} icon={<ArrowIcon />} />
          <T style={{ fontSize: 12, color: C.muted, textAlign: 'center' }}>Stroll will ask to use your phone’s step counter so your walks count.</T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: C.leaf, borderBottomLeftRadius: 70, borderBottomRightRadius: 70, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end' },
  brand: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandMark: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  hero: { marginBottom: -6 },
  body: { paddingHorizontal: 20, paddingTop: 22, gap: 14 },
  input: { height: 52, borderRadius: 16, borderWidth: 2, borderColor: '#D3E5C7', backgroundColor: '#fff', paddingHorizontal: 16, fontFamily: F.bodyBold, fontSize: 16, color: C.ink },
});
