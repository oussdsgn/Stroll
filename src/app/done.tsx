import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti } from '@/components/confetti';
import { FlagIcon, FlameIcon, MedalIcon, MountainIcon, StarIcon } from '@/components/icons';
import { BigButton, Card, IconTile, SectionHead, T, s } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { fmt, kcal, km, levelTitle } from '@/lib/game';
import { useStroll } from '@/lib/store';

function Reward({ i, icon, bg, title, sub, value, valueColor }: { i: number; icon: ReactNode; bg: string; title: string; sub?: string; value?: string; valueColor?: string }) {
  return (
    <Animated.View entering={FadeInDown.delay(150 + i * 120).springify()} style={styles.reward}>
      <IconTile bg={bg}>{icon}</IconTile>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: F.bodyBlack, fontSize: 15 }}>{title}</T>
        {sub ? <T style={s.small}>{sub}</T> : null}
      </View>
      {value ? (
        <T display style={{ fontSize: 20, color: valueColor }}>
          {value}
        </T>
      ) : null}
    </Animated.View>
  );
}

export default function Done() {
  const insets = useSafeAreaInsets();
  const { state, lastResult: r } = useStroll();

  const hop = useSharedValue(0);
  useEffect(() => {
    hop.set(withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [hop]);
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -10 * hop.get() }] }));

  // Return to the tabs underneath this screen rather than stacking a second copy.
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  useEffect(() => {
    if (!r) leave();
    // Only on arrival: opened without a finished walk (e.g. from a link).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!r) return null;

  const h = new Date().getHours();
  const celebrate = r.newQuests.length > 0 || r.newBadges.length > 0 || r.levelUp > 0;
  const rewards: ReactNode[] = [];
  let i = 0;
  rewards.push(<Reward key="xp" i={i++} bg={C.sunBg} icon={<StarIcon color={C.sun} />} title="Experience" value={`+${fmt(r.xp)} XP`} valueColor={C.deep} />);
  if (r.levelUp)
    rewards.push(<Reward key="lv" i={i++} bg={C.sunBg} icon={<MountainIcon color="#E0920B" />} title="Level up!" sub={`You’re now a ${levelTitle(r.levelUp)}`} value={`Lv ${r.levelUp}`} valueColor={C.sunInk} />);
  r.newQuests.forEach((q) => rewards.push(<Reward key={q.id} i={i++} bg={C.greenBg} icon={<FlagIcon color={C.green} />} title="Quest complete" sub={q.name} value={`+${q.xp}`} valueColor={C.deep} />));
  r.newBadges.forEach((b) => rewards.push(<Reward key={b.id} i={i++} bg={C.blueBg} icon={<MedalIcon color={C.blue} />} title={`New badge: ${b.name}`} />));
  if (r.streakUp)
    rewards.push(<Reward key="st" i={i++} bg={C.orangeBg} icon={<FlameIcon color={C.orange} />} title="Streak extended" value={`${r.streakUp} day${r.streakUp > 1 ? 's' : ''}`} valueColor={C.orangeInk} />);

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={[styles.top, { paddingTop: insets.top }]}>
          <Animated.View style={hopStyle}>
            <Image source={require('@/assets/images/stroll/cheer.jpg')} style={{ width: 230, height: 230 }} accessibilityLabel="The walker celebrating" />
          </Animated.View>
          <T display style={{ fontSize: 32, textAlign: 'center' }}>
            {r.goalHit ? 'Daily goal smashed!' : r.steps >= 3000 ? 'Great walk!' : 'Nice stroll!'}
          </T>
          <T style={{ fontFamily: F.bodyBold, color: '#24461F' }}>
            {h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening'} walk · {Math.max(1, Math.round(r.secs / 60))} min
          </T>
        </View>

        <View style={{ paddingHorizontal: 16, gap: 10 }}>
          <Card style={styles.sum}>
            <Sum value={fmt(r.steps)} label="steps" />
            <Sum value={km(state, r.steps).toFixed(2)} label="km" border />
            <Sum value={fmt(kcal(state, r.steps))} label="kcal" />
          </Card>
          <SectionHead title="Rewards earned" />
          <View style={{ gap: 8 }}>{rewards}</View>
          <View style={{ marginTop: 6 }}>
            <BigButton
              label="Collect rewards"
              onPress={() => {
                leave();
              }}
            />
          </View>
        </View>
      </ScrollView>
      {celebrate ? <Confetti /> : null}
    </View>
  );
}

function Sum({ value, label, border }: { value: string; label: string; border?: boolean }) {
  return (
    <View style={[{ flex: 1, alignItems: 'center' }, border && { borderLeftWidth: 2, borderRightWidth: 2, borderColor: C.divider }]}>
      <T display style={{ fontSize: 24, lineHeight: 28 }}>
        {value}
      </T>
      <T style={s.small}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: C.leaf, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, alignItems: 'center', paddingBottom: 44, gap: 2 },
  sum: { flexDirection: 'row', marginTop: -28, paddingVertical: 14 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9 },
});
