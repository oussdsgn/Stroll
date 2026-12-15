import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClockIcon, FlagIcon, FlameIcon, MountainIcon, StepsIcon } from '@/components/icons';
import { Bar, Card, IconTile, Pill, SectionHead, T, s } from '@/components/ui';
import { C, F, TAB_SPACE } from '@/constants/theme';
import { bestStreak, fmt, keyToDate, level, levelTitle, quests, stepsOn, streak, todayKey, weekKeys, type Quest } from '@/lib/game';
import { useStroll } from '@/lib/store';

const QUEST_LOOK: Record<Quest['kind'], { color: string; bg: string; ink: string }> = {
  steps: { color: C.green, bg: C.greenBg, ink: C.ink },
  clock: { color: C.sun, bg: C.sunBg, ink: C.ink },
  flag: { color: C.orange, bg: C.orangeBg, ink: C.ink },
  mountain: { color: C.blue, bg: C.blueBg, ink: C.blueInk },
};

function QuestIcon({ kind, color }: { kind: Quest['kind']; color: string }) {
  if (kind === 'steps') return <StepsIcon color={color} />;
  if (kind === 'clock') return <ClockIcon color={color} />;
  if (kind === 'flag') return <FlagIcon color={color} />;
  return <MountainIcon color={color} />;
}

function resetsIn() {
  const now = new Date();
  const mid = new Date(now);
  mid.setHours(24, 0, 0, 0);
  const left = mid.getTime() - now.getTime();
  return `Resets in ${Math.floor(left / 3_600_000)}h ${Math.floor((left % 3_600_000) / 60_000)}m`;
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
  const w = q.weekly;
  const wPct = Math.min(100, (w.v / w.max) * 100);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: TAB_SPACE + insets.bottom, paddingHorizontal: 16, gap: 12 }}>
      <T display style={{ fontSize: 34, lineHeight: 38, marginLeft: 6 }}>
        Quests
      </T>

      <View style={styles.level}>
        <View style={styles.badge}>
          <T style={{ fontFamily: F.bodyBlack, fontSize: 10, letterSpacing: 0.8 }}>LEVEL</T>
          <T display style={{ fontSize: 28, lineHeight: 30 }}>
            {L.L}
          </T>
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
            <T style={styles.levelText}>{levelTitle(L.L)}</T>
            <T style={styles.levelText}>
              {fmt(L.x)} / {fmt(L.hi)} XP
            </T>
          </View>
          <Bar pct={((L.x - L.lo) / (L.hi - L.lo)) * 100} color={C.lime} track={C.deep} height={10} />
          <T style={{ color: '#E6F7DA', fontSize: 12, marginTop: 6 }}>
            {fmt(L.hi - L.x)} XP to level {L.L + 1} · 1 XP every 10 steps
          </T>
        </View>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T style={{ fontFamily: F.bodyBlack, fontSize: 15 }}>{streak(state)}-day streak</T>
          <T style={s.small}>Best: {bestStreak(state)} days</T>
        </View>
        <View style={styles.days}>
          {weekKeys().map((k) => {
            const on = stepsOn(state, k) >= state.goal;
            return (
              <View key={k} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
                <View style={[styles.flame, on && styles.flameOn]}>{on ? <FlameIcon size={18} /> : null}</View>
                <T style={{ fontSize: 11, color: k === t ? C.ink : C.muted, fontFamily: k === t ? F.bodyBlack : F.body }}>
                  {keyToDate(k).toLocaleDateString('en-US', { weekday: 'narrow' })}
                </T>
              </View>
            );
          })}
        </View>
      </Card>

      <SectionHead title="Daily quests" right={resetsIn()} />
      <View style={{ gap: 8 }}>
        {q.daily.map((d) => {
          const look = QUEST_LOOK[d.kind];
          const pct = Math.min(100, (d.v / d.max) * 100);
          const done = pct >= 100;
          const val = d.unit ? `${Math.min(d.max, Math.floor(d.v))} / ${d.max} ${d.unit}` : `${fmt(Math.min(d.v, d.max))} / ${fmt(d.max)}`;
          return (
            <Card key={d.id} style={[s.row, { paddingVertical: 10, paddingHorizontal: 12 }]}>
              <IconTile bg={look.bg}>
                <QuestIcon kind={d.kind} color={look.color} />
              </IconTile>
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: F.bodyBlack, fontSize: 14 }}>{d.name}</T>
                <T style={s.small}>{val}</T>
                <Bar pct={pct} color={look.color} height={8} />
              </View>
              {done ? <Pill label="Done" bg={C.green} color="#fff" /> : <Pill label={`+${d.xp} XP`} bg={look.bg} color={C.ink} />}
            </Card>
          );
        })}
      </View>

      <SectionHead title="Weekly challenge" />
      <View style={styles.weekly}>
        <IconTile bg={C.blue} size={46}>
          <MountainIcon size={24} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T style={{ fontFamily: F.bodyBlack, fontSize: 14 }}>Trailblazer</T>
            <T style={{ fontFamily: F.bodyBlack, fontSize: 14, color: C.blueInk }}>{wPct >= 100 ? 'Done' : `+${w.xp} XP`}</T>
          </View>
          <T style={{ fontSize: 12, color: '#2F5C8F' }}>Walk 40 km this week · {w.v.toFixed(1)} km done</T>
          <Bar pct={wPct} color={C.blue} track="#fff" height={8} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  level: { backgroundColor: C.green, borderRadius: 24, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: '#FFC93C',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E0920B',
    shadowOpacity: 1,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  levelText: { color: '#fff', fontFamily: F.bodyBlack, fontSize: 13 },
  days: { flexDirection: 'row', marginTop: 10 },
  flame: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#C6DDB8', alignItems: 'center', justifyContent: 'center' },
  flameOn: { backgroundColor: C.orange, borderWidth: 0 },
  weekly: { backgroundColor: C.blueBg, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
