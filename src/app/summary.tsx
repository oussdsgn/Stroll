import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { Confetti } from '@/components/confetti';
import { BackIcon, ExpandIcon } from '@/components/icons';
import { RealMap } from '@/components/real-map';
import { BigButton, Pill, T } from '@/components/ui';
import { C, frost, R, TYPE } from '@/constants/theme';
import { fmt, levelTitle, mmss, pace, sessionTitle, speedKmh, SPORTS, swimPace, type Session } from '@/lib/game';
import { useStroll } from '@/lib/store';

const ART: Record<Session['sport'], number> = {
  walk: require('@/assets/images/stroll/walker-rest.webp'),
  run: require('@/assets/images/stroll/runner.webp'),
  cycle: require('@/assets/images/stroll/cyclist.webp'),
  swim: require('@/assets/images/stroll/swimmer.webp'),
};

function stats(x: Session): [string, string, string?][] {
  const dist: [string, string, string?] = x.sport === 'swim' ? ['Laps', String(x.laps)] : ['Distance', (x.meters / 1000).toFixed(2), 'km'];
  const third: [string, string, string?] =
    x.sport === 'cycle'
      ? ['Avg speed', speedKmh(x.secs, x.meters).toFixed(1), 'km/h']
      : x.sport === 'swim'
        ? ['Pace', swimPace(x.secs, x.meters), '/100m']
        : x.sport === 'run'
          ? ['Pace', pace(x.secs, x.meters), '/km']
          : ['Steps', fmt(x.steps)];
  const fourth: [string, string, string?] = x.avgHr ? ['Avg heart rate', String(x.avgHr), 'bpm'] : ['Calories', fmt(x.kcal), 'kcal'];
  return [dist, ['Time', mmss(x.secs)], third, fourth];
}

export default function Summary() {
  const insets = useSafeAreaInsets();
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { state, lastResult } = useStroll();
  const x = state.sessions.find((s) => s.id === id);
  const r = fresh && lastResult?.session.id === id ? lastResult : null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!x) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: C.page }}>
        <T w="heavy">This workout is no longer saved.</T>
        <BigButton label="Back" onPress={close} style={{ paddingHorizontal: 30 }} />
      </View>
    );
  }
  const meta = SPORTS[x.sport];
  const title = r?.goalHit ? 'Daily goal smashed!' : r?.challengeDone ? 'Challenge complete!' : `Great ${meta.noun}!`;
  const celebrate = !!r && (r.newQuests.length > 0 || r.newBadges.length > 0 || r.levelUp > 0);
  const chips: { label: string; bg: string; color: string }[] = [];
  if (r) {
    chips.push({ label: `+${fmt(r.xp)} XP`, bg: C.lime, color: C.ink });
    if (r.levelUp) chips.push({ label: `Level ${r.levelUp} · ${levelTitle(r.levelUp)}`, bg: C.ink, color: C.lime });
    r.newQuests.forEach((q) => chips.push({ label: q.id === 'chal' ? 'Daily challenge done' : q.name, bg: C.lavender2, color: C.purpleInk }));
    if (r.streakUp) chips.push({ label: `${r.streakUp}-day streak`, bg: C.orangeSoft, color: C.orangeInk });
    r.newBadges.forEach((b) => chips.push({ label: `New badge: ${b.name}`, bg: C.skySoft, color: C.skyInk }));
  }

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.4} />}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {x.route.length > 1 ? (
          <View>
            <RealMap route={x.route} height={360 + insets.top} color={meta.color} radius={0} creditTop={insets.top + 70} />
            {/* The map itself is fixed here: a tap anywhere on it opens the full-screen map to zoom in. */}
            <Pressable accessibilityRole="button" accessibilityLabel="Open the route on a full-screen map" onPress={() => router.push({ pathname: '/route', params: { id: x.id } })} style={StyleSheet.absoluteFill} />
            <View pointerEvents="none" style={[styles.expand, { bottom: 44 }]}>
              <Glass radius={R.pill} style={styles.expandChip}>
                <ExpandIcon size={16} color={C.ink} />
                <T w="heavy" style={{ fontSize: TYPE.label }}>
                  Explore map
                </T>
              </Glass>
            </View>
          </View>
        ) : (
          <View style={{ height: 300 + insets.top, backgroundColor: meta.soft, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
            <Image source={ART[x.sport]} contentFit="contain" style={{ width: 260, height: 200 }} />
          </View>
        )}
        <View style={[styles.back, { top: insets.top + 14 }]}>
          <GlassButton label="Close" onPress={close}>
            <BackIcon color={C.ink} />
          </GlassButton>
        </View>

        <Glass tone="sheet" radius={R.sheet} style={styles.sheet}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <T style={{ fontSize: TYPE.body, color: C.muted }}>
                {new Date(x.start).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' })} · {sessionTitle(x)}
              </T>
              <T w="heavy" style={{ fontSize: TYPE.title, lineHeight: 32, marginTop: 2 }}>
                {title}
              </T>
            </View>
            <View style={styles.avatar}>
              <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 100, height: 100, marginLeft: -13, marginTop: -6 }} />
            </View>
          </View>

          <View style={styles.grid}>
            {stats(x).map(([label, value, unit], i) => (
              <Animated.View key={label} entering={FadeInDown.delay(100 + i * 80)} style={[styles.stat, label === 'Avg heart rate' && { backgroundColor: 'rgba(253,231,238,0.8)' }]}>
                <T style={{ fontSize: TYPE.label, color: label === 'Avg heart rate' ? C.pinkInk : C.muted }}>{label}</T>
                <T w="heavy" style={{ fontSize: TYPE.stat }}>
                  {value}
                  {unit ? <T style={{ fontSize: TYPE.body }}> {unit}</T> : null}
                </T>
              </Animated.View>
            ))}
          </View>
          {x.sport === 'cycle' && x.climbM ? <T style={{ fontSize: TYPE.body, color: C.muted }}>Climb: {x.climbM} m · {fmt(x.kcal)} kcal</T> : null}

          {chips.length ? (
            <View style={{ gap: 10 }}>
              <T w="heavy" style={{ fontSize: TYPE.heading, marginTop: 4 }}>
                Rewards
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {chips.map((c, i) => (
                  <Animated.View key={c.label} entering={FadeInDown.delay(300 + i * 100).springify()}>
                    <Pill label={c.label} bg={c.bg} color={c.color} style={{ paddingHorizontal: 12, paddingVertical: 8 }} />
                  </Animated.View>
                ))}
              </View>
            </View>
          ) : null}

          <BigButton label={r ? 'Collect rewards' : 'Done'} variant="dark" onPress={close} style={{ marginTop: 8 }} />
        </Glass>
      </ScrollView>
      {celebrate ? <Confetti /> : null}
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  back: { position: 'absolute', left: 18 },
  expand: { position: 'absolute', right: 16 },
  expandChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  sheet: { marginTop: -30, minHeight: 520, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 14 },
  avatar: { width: 74, height: 74, borderRadius: R.md, backgroundColor: C.purple, overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48.4%', ...frost, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 12 },
});
