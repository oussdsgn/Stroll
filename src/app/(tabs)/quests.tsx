import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BoltIcon, FlagIcon, FlameIcon, LockIcon, MountainIcon, StarIcon, StepsIcon } from '@/components/icons';
import { Bar, Pill, SectionHead, SportIcon, T } from '@/components/ui';
import { BlurredPark, GlassScreen } from '@/components/glass';
import { C, TAB_SPACE } from '@/constants/theme';
import { BADGES, bestStreak, fmt, isActiveDay, keyToDate, level, levelTitle, quests, streak, todayKey, weekKeys, type Badge, type Quest } from '@/lib/game';
import { useStroll } from '@/lib/store';

const LOOK: Record<Quest['kind'], { bg: string; color: string; ink: string; icon: ReactNode }> = {
  steps: { bg: C.limeSoft, color: C.limeDeep, ink: C.limeInk, icon: <StepsIcon size={20} color="#5E8A12" /> },
  bolt: { bg: C.lavender, color: C.purple, ink: C.purpleInk, icon: <BoltIcon size={20} color={C.purpleDeep} /> },
  flag: { bg: C.skySoft, color: C.sky, ink: C.skyInk, icon: <FlagIcon size={20} color={C.skyInk} /> },
  mountain: { bg: C.orangeSoft, color: C.orange, ink: C.orangeInk, icon: <MountainIcon size={20} color={C.orangeInk} /> },
};

function BadgeArt({ b }: { b: Badge }) {
  if (b.label)
    return (
      <T w="heavy" style={{ color: b.ink, fontSize: 15 }}>
        {b.label}
      </T>
    );
  if (b.icon === 'flame') return <FlameIcon size={24} color={b.ink} />;
  if (b.icon === 'run') return <SportIcon sport="run" size={24} color={b.ink} />;
  if (b.icon === 'bike') return <SportIcon sport="cycle" size={24} color={b.ink} />;
  if (b.icon === 'swim') return <SportIcon sport="swim" size={24} color={b.ink} />;
  if (b.icon === 'star') return <StarIcon size={24} color={b.ink} />;
  return <StepsIcon size={24} color={b.ink} />;
}

function resetsIn() {
  const now = new Date();
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const h = Math.floor((mid.getTime() - now.getTime()) / 3_600_000);
  return h >= 1 ? `Resets in ${h} h` : 'Resets soon';
}

export default function Quests() {
  const insets = useSafeAreaInsets();
  const { state } = useStroll();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  const L = level(state);
  const q = quests(state);
  const t = todayKey();
  const got = BADGES.filter((b) => b.test(state)).length;

  const row = (x: Quest) => {
    const look = LOOK[x.kind];
    const pct = Math.min(100, (x.v / x.max) * 100);
    const done = pct >= 100;
    const val = x.unit && x.unit !== 'steps' ? `${x.unit === 'km' ? x.v.toFixed(1) : Math.floor(Math.min(x.v, x.max))} / ${x.max} ${x.unit}` : `${fmt(Math.min(x.v, x.max))} / ${fmt(x.max)}`;
    return (
      <Pressable key={x.id} accessibilityRole={x.id === 'chal' ? 'button' : undefined} disabled={x.id !== 'chal'} onPress={() => router.push('/challenge')} style={styles.quest}>
        <View style={[styles.qIcon, { backgroundColor: look.bg }]}>{look.icon}</View>
        <View style={{ flex: 1 }}>
          <T w="heavy" style={{ fontSize: 14 }}>
            {x.name}
          </T>
          <T style={{ fontSize: 12, color: C.muted }}>{val}</T>
          <Bar pct={pct} color={look.color} height={7} />
        </View>
        {done ? <Pill label="Done" bg={C.ink} color={C.lime} /> : <Pill label={`+${x.xp} XP`} bg={look.bg} color={look.ink} />}
      </Pressable>
    );
  };

  return (
    <GlassScreen backdrop={<BlurredPark shift={0.7} />}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: TAB_SPACE + insets.bottom + 8, paddingHorizontal: 20, gap: 12 }}>
      <T w="heavy" style={{ fontSize: 28 }}>
        Quests
      </T>

      <View style={styles.level}>
        <View style={styles.lvBadge}>
          <T w="heavy" style={{ fontSize: 10, letterSpacing: 0.8 }}>
            LEVEL
          </T>
          <T w="heavy" style={{ fontSize: 28, lineHeight: 30 }}>
            {L.L}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
            <T w="heavy" style={{ color: '#fff', fontSize: 13 }}>
              {levelTitle(L.L)}
            </T>
            <T w="heavy" style={{ color: '#fff', fontSize: 13 }}>
              {fmt(L.x)} / {fmt(L.hi)} XP
            </T>
          </View>
          <Bar pct={((L.x - L.lo) / (L.hi - L.lo)) * 100} color={C.lime} track="rgba(255,255,255,.25)" height={10} style={{ marginTop: 8 }} />
          <T w="semi" style={{ color: C.lavender, fontSize: 12, marginTop: 6 }}>
            {fmt(L.hi - L.x)} XP to level {L.L + 1}
          </T>
        </View>
      </View>

      <View style={styles.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T w="heavy" style={{ fontSize: 14 }}>
            {streak(state)}-day streak
          </T>
          <T style={{ fontSize: 12, color: C.muted }}>Best {bestStreak(state)} days</T>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          {weekKeys().map((k) => {
            const on = isActiveDay(state, k);
            const today = k === t;
            return (
              <View key={k} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={[styles.day, on ? { backgroundColor: today ? C.lime : C.purple, borderWidth: today ? 3 : 0, borderColor: C.ink } : styles.dayOff]} />
                <T w={today ? 'heavy' : 'bold'} style={{ fontSize: 11, color: today ? C.ink : C.muted }}>
                  {keyToDate(k).toLocaleDateString('en-US', { weekday: 'narrow' })}
                </T>
              </View>
            );
          })}
        </View>
        <T w="semi" style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
          An active day: your step goal, or 30 minutes of any sport.
        </T>
      </View>

      <SectionHead title="Today" right={resetsIn()} />
      <View style={{ gap: 8 }}>{q.daily.map(row)}</View>
      <SectionHead title="This week" />
      {row(q.weekly)}

      <SectionHead title="Badges" right={`${got} of ${BADGES.length}`} />
      <View style={styles.badges}>
        {BADGES.map((b) => {
          const ok = b.test(state);
          return (
            <View key={b.id} style={styles.badge} accessibilityLabel={`${b.name}: ${b.desc}${ok ? '' : ', locked'}`}>
              <View style={[styles.medal, { backgroundColor: ok ? b.color : C.line }]}>{ok ? <BadgeArt b={b} /> : <LockIcon color="#9A9AB0" />}</View>
              <T w="heavy" style={{ fontSize: 11, textAlign: 'center', color: ok ? C.ink : C.muted }}>
                {b.name}
              </T>
              <T style={{ fontSize: 10, textAlign: 'center', color: C.muted }} numberOfLines={2}>
                {b.desc}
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
  level: { backgroundColor: C.purple, borderRadius: 24, padding: 14, flexDirection: 'row', gap: 14, alignItems: 'center' },
  lvBadge: { width: 62, height: 62, borderRadius: 20, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 26, paddingHorizontal: 14, paddingVertical: 12 },
  day: { width: 34, height: 34, borderRadius: 17 },
  dayOff: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#C9C9D6' },
  quest: { backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 22, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  qIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: { width: '23.3%', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 4 },
  medal: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
