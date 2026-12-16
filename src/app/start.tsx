import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BoltIcon, CloseIcon } from '@/components/icons';
import { IconTile, RoundButton, T, s } from '@/components/ui';
import { Glass } from '@/components/glass';
import { C } from '@/constants/theme';
import { challengeFor, SPORTS, type Sport } from '@/lib/game';
import { useStroll } from '@/lib/store';

const SUB: Record<Sport, string> = {
  walk: 'Steps · GPS route',
  run: 'Pace · splits · route',
  cycle: 'Speed · distance · route',
  swim: 'Laps · pool',
};

export default function Start() {
  const insets = useSafeAreaInsets();
  const { startWorkout, live } = useStroll();
  const [busy, setBusy] = useState<Sport | null>(null);
  const c = challengeFor();

  const go = async (sport: Sport) => {
    if (busy) return;
    if (!live) {
      setBusy(sport);
      await startWorkout(sport);
    }
    router.replace('/live');
  };

  const card = (sport: Sport, bg: string, fg: string, sub: string, art: ReactNode) => (
    <Pressable key={sport} accessibilityRole="button" accessibilityLabel={`Start a ${SPORTS[sport].noun}`} onPress={() => go(sport)} style={({ pressed }) => [styles.card, { backgroundColor: bg }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <T w="heavy" style={{ fontSize: 18, color: fg }}>
        {SPORTS[sport].label}
      </T>
      <T style={{ fontSize: 12, color: sub, maxWidth: 110 }}>{SUB[sport]}</T>
      {art}
      {busy === sport ? <ActivityIndicator color={fg} style={{ position: 'absolute', right: 14, top: 14 }} /> : null}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(30,24,80,.45)' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={{ flex: 1 }} onPress={() => router.back()} />
      <Glass tone="sheet" radius={38} style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.handle} />
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <T w="heavy" style={{ fontSize: 24 }}>
            What are we doing?
          </T>
          <RoundButton label="Close" onPress={() => router.back()} size={40}>
            <CloseIcon size={18} color={C.ink} />
          </RoundButton>
        </View>
        <View style={styles.grid}>
          {card(
            'walk',
            'rgba(214,246,140,0.96)',
            C.ink,
            C.limeInk,
            <View style={{ position: 'absolute', right: 8, bottom: 0, width: 74, height: 134 }}>
              <Image source={require('@/assets/images/stroll/walker-leg-back.webp')} style={StyleSheet.absoluteFill} />
              <Image source={require('@/assets/images/stroll/walker-leg-front.webp')} style={StyleSheet.absoluteFill} />
              <Image source={require('@/assets/images/stroll/walker-body.webp')} style={StyleSheet.absoluteFill} />
            </View>,
          )}
          {card('run', 'rgba(222,216,255,0.96)', C.ink, C.purpleInk, <Image source={require('@/assets/images/stroll/runner.webp')} contentFit="contain" style={{ position: 'absolute', right: 4, bottom: 4, width: 96, height: 124 }} />)}
          {card('cycle', 'rgba(255,226,204,0.96)', C.ink, C.orangeInk, <Image source={require('@/assets/images/stroll/cyclist.webp')} contentFit="contain" style={{ position: 'absolute', right: -4, bottom: 4, width: 120, height: 118 }} />)}
          {card('swim', 'rgba(208,237,251,0.96)', C.ink, C.skyInk, <Image source={require('@/assets/images/stroll/swimmer.webp')} contentFit="contain" style={{ position: 'absolute', right: -10, bottom: 14, width: 160, height: 80 }} />)}
        </View>
        {c.sport !== 'any' ? (
          <Pressable accessibilityRole="button" onPress={() => go(c.sport as Sport)} style={styles.chal}>
            <IconTile bg={C.lavender}>
              <BoltIcon size={20} color={C.purpleDeep} />
            </IconTile>
            <View style={{ flex: 1 }}>
              <T w="heavy" style={{ fontSize: 14 }}>
                Today’s challenge: {c.title}
              </T>
              <T w="semi" style={{ fontSize: 12, color: C.muted }}>
                Start a {SPORTS[c.sport as Sport].noun} for it
              </T>
            </View>
            <View style={styles.go}>
              <T w="heavy" style={{ color: '#fff', fontSize: 12 }}>
                Go
              </T>
            </View>
          </Pressable>
        ) : null}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  handle: { width: 44, height: 5, borderRadius: 99, backgroundColor: 'rgba(23,23,43,0.18)', alignSelf: 'center', marginBottom: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47.8%', height: 184, borderRadius: 28, padding: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  chal: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 24, padding: 12 },
  go: { backgroundColor: C.ink, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
});
