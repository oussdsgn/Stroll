import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { BlurredPark, GlassScreen } from '@/components/glass';
import { CountUp } from '@/components/count-up';
import { BackIcon, BoltIcon, CheckIcon } from '@/components/icons';
import { BigButton, Card, RoundButton, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { challengeFor, challengeProgress, dayKey, fmt, SPORTS, type Sport } from '@/lib/game';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

const R = 130;
const ARC = Math.PI * R;

export default function ChallengeScreen() {
  const insets = useSafeAreaInsets();
  const { state, live, startWorkout } = useStroll();
  const now = useNow();
  const c = challengeFor();
  const v = challengeProgress(state);
  const pct = Math.min(100, Math.round((v / c.max) * 100));
  const done = pct >= 100;
  const fmtV = (n: number) => (c.unit === 'km' ? n.toFixed(1) : fmt(n));

  const start = async () => {
    if (c.sport === 'any') return router.push('/start');
    if (!live) await startWorkout(c.sport as Sport);
    router.push('/live');
  };
  const upcoming = [1, 2].map((d) => ({ d, c: challengeFor(dayKey(now + d * 86_400_000)) }));

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.15} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 14 }}>
      <RoundButton label="Back" onPress={() => router.back()}>
        <BackIcon color={C.ink} />
      </RoundButton>

      <View style={{ alignItems: 'center' }}>
        <T style={{ fontSize: 14, color: C.muted }}>{done ? 'You did it!' : pct > 0 ? 'Great work!' : 'Today’s challenge'}</T>
        <T w="heavy" style={{ fontSize: 28, lineHeight: 32, textAlign: 'center', marginTop: 4 }}>
          {done ? 'Daily challenge complete' : pct >= 50 ? 'Your daily challenge\nis almost done' : c.title}
        </T>
      </View>

      <View style={{ height: 196, alignItems: 'center' }}>
        <Svg width={350} height={190} viewBox="0 0 350 190" accessibilityLabel={`Challenge progress ${pct} percent`}>
          <Defs>
            <Pattern id="hatch" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <Rect width={10} height={10} fill="#EDEDF3" />
              <Path d="M0 0v10" stroke="#D3D3DE" strokeWidth={4} />
            </Pattern>
          </Defs>
          <Path d="M45 175 A130 130 0 0 1 305 175" fill="none" stroke="url(#hatch)" strokeWidth={64} />
          {pct > 0 ? <Path d="M45 175 A130 130 0 0 1 305 175" fill="none" stroke={C.purple} strokeWidth={64} strokeDasharray={`${(pct / 100) * ARC} 1000`} /> : null}
          {pct > 1 && pct < 100 ? <Path d="M45 175 A130 130 0 0 1 305 175" fill="none" stroke={C.lime} strokeWidth={64} strokeDasharray={`4 1000`} strokeDashoffset={-((pct / 100) * ARC - 2)} /> : null}
        </Svg>
        <View style={{ position: 'absolute', bottom: 8, alignItems: 'center' }}>
          <CountUp value={pct} format={(n) => `${Math.round(n)}%`} style={{ fontSize: 44, lineHeight: 48 }} />
          <T style={{ fontSize: 12, color: C.muted }}>Progress</T>
        </View>
      </View>

      <View style={styles.banner}>
        <BoltIcon size={20} color={C.ink} />
        <T w="heavy" style={{ flex: 1, fontSize: 14 }}>
          {done ? `+${c.xp} XP earned` : pct === 0 ? `Finish it for +${c.xp} XP` : `${100 - pct}% to go`}
        </T>
        {!done ? <BigButton label={live ? 'Back to workout' : 'Keep going'} variant="dark" onPress={start} style={{ height: 38, paddingHorizontal: 14 }} /> : null}
      </View>

      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T w="heavy" style={{ fontSize: 16 }}>
            {c.title}
          </T>
          <T w="heavy" style={{ fontSize: 12, color: C.purpleDeep }}>
            +{c.xp} XP
          </T>
        </View>
        <T w="semi" style={{ fontSize: 13, color: C.muted }}>
          {c.desc}
        </T>
        {c.intervals ? (
          <View style={{ gap: 8, marginTop: 6 }}>
            {Array.from({ length: c.intervals.rounds }, (_, i) => {
              const per = c.intervals!.brisk + c.intervals!.easy;
              const roundDone = v >= (i + 1) * per;
              const now = !roundDone && v >= i * per;
              const left = Math.ceil((i + 1) * per - v);
              return (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[styles.dot, roundDone ? { backgroundColor: C.purple } : now ? styles.dotNow : styles.dotNext]}>{roundDone ? <CheckIcon size={14} /> : null}</View>
                  <T style={{ flex: 1, fontSize: 14, color: roundDone || now ? C.ink : C.muted }}>Round {i + 1}</T>
                  <T w={now ? 'heavy' : 'bold'} style={{ fontSize: 13, color: now ? C.purpleDeep : C.muted }}>
                    {roundDone ? 'Done' : now ? `${left} min left` : `${per} min`}
                  </T>
                </View>
              );
            })}
          </View>
        ) : (
          <T w="heavy" style={{ fontSize: 14, marginTop: 4 }}>
            {fmtV(v)} / {fmtV(c.max)} {c.unit}
          </T>
        )}
        {c.sport !== 'any' ? (
          <T style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
            Counts {SPORTS[c.sport as Sport].noun}s you do in Stroll today.
          </T>
        ) : null}
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T w="heavy" style={{ fontSize: 16 }}>
          Coming up
        </T>
        <T style={{ fontSize: 12, color: C.muted }}>A new one every morning</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {upcoming.map(({ d, c: u }) => {
          const sp = u.sport === 'any' ? null : SPORTS[u.sport as Sport];
          return (
            <View key={d} style={[styles.next, { backgroundColor: sp?.soft ?? C.lavender }]}>
              <T style={{ fontSize: 11, color: sp?.ink ?? C.purpleInk }}>{d === 1 ? 'Tomorrow' : new Date(now + d * 86_400_000).toLocaleDateString('en-US', { weekday: 'long' })}</T>
              <T w="heavy" style={{ fontSize: 13 }}>
                {u.title}
              </T>
            </View>
          );
        })}
      </View>
    </ScrollView>
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.lime, borderRadius: 99, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, minHeight: 54 },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  dotNow: { borderWidth: 3, borderColor: C.purple, backgroundColor: C.lavender },
  dotNext: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#C9C9D6' },
  next: { flex: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
});
