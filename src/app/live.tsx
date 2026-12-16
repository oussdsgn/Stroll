import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { ChevronDownIcon, FastIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from '@/components/icons';
import { RouteMap } from '@/components/route-map';
import { SportScene } from '@/components/sport-scene';
import { Bar, T, TickBar } from '@/components/ui';
import { C } from '@/constants/theme';
import { challengeFor, fmt, mmss, pace, sessionKcal, speedKmh, SPORTS, stepsOn, swimPace, todayKey } from '@/lib/game';
import { useStroll } from '@/lib/store';

const THEME = {
  walk: { bg: C.page, fg: C.ink, sub: C.muted, tile: '#fff', accent: C.purple },
  run: { bg: C.ink, fg: '#fff', sub: C.mutedOnDark, tile: C.ink2, accent: C.purple },
  cycle: { bg: '#FFF6EF', fg: C.ink, sub: C.muted, tile: '#fff', accent: C.orange },
  swim: { bg: '#EEF8FD', fg: C.ink, sub: '#4C6A78', tile: '#fff', accent: C.sky },
} as const;
const MAX_HR = 190;
const zoneOf = (bpm: number) => Math.min(5, Math.max(1, Math.floor(((bpm / MAX_HR) * 100 - 50) / 10) + 1));
const ZONES = ['', 'Recovery', 'Easy', 'Aerobic', 'Threshold', 'Max'];

export default function Live() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const { state, live, togglePause, toggleFast, addLap, finishWorkout, discardWorkout } = useStroll();
  const [confirm, setConfirm] = useState(false);
  const leaving = useRef(false);

  useEffect(() => {
    if (!live && !leaving.current) router.back();
  }, [live]);
  if (!live) return null;

  const sport = live.sport;
  const th = THEME[sport];
  const meta = SPORTS[sport];
  const resting = live.paused || live.idle;
  const stageH = Math.min(320, Math.max(240, winH * 0.36));
  const demo = live.stepSource === 'demo' || (sport === 'cycle' && live.gps !== 'on');
  const kcal = sessionKcal(state, sport, live.secs);
  const c = challengeFor();
  const chalHere = c.sport === sport;

  const onFinish = () => {
    const moved = live.steps > 0 || live.meters > 20 || live.laps > 0 || live.secs > 60;
    if (!moved) {
      if (!confirm) return setConfirm(true);
      leaving.current = true;
      discardWorkout();
      router.back();
      return;
    }
    leaving.current = true;
    const r = finishWorkout();
    if (r) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace({ pathname: '/summary', params: { id: r.session.id, fresh: '1' } });
    } else leaving.current = false;
  };

  const stateLabel = live.paused ? 'Paused' : live.idle ? 'Resting' : meta.verb;
  const tile = (label: string, value: string, unit?: string, tint?: string, ink?: string) => (
    <View style={[styles.tile, { backgroundColor: tint ?? th.tile }]}>
      <T style={{ fontSize: 11, color: ink ?? th.sub }}>{label}</T>
      <T w="heavy" style={{ fontSize: 20, color: tint ? C.ink : th.fg }}>
        {value}
        {unit ? <T style={{ fontSize: 11, color: tint ? C.ink : th.fg }}> {unit}</T> : null}
      </T>
    </View>
  );

  // ---- interval coaching (today's challenge on a walk) ----
  let coach: ReactNode = null;
  if (chalHere && c.intervals && sport === 'walk') {
    const cycleSecs = (c.intervals.brisk + c.intervals.easy) * 60;
    const round = Math.floor(live.secs / cycleSecs);
    const inCycle = live.secs % cycleSecs;
    const brisk = inCycle < c.intervals.brisk * 60;
    const left = brisk ? c.intervals.brisk * 60 - inCycle : cycleSecs - inCycle;
    coach =
      round < c.intervals.rounds ? (
        <View style={[styles.coach, { backgroundColor: brisk ? C.purple : C.ink }]}>
          <T style={{ fontSize: 11, color: C.lavender }}>
            Challenge · round {round + 1} of {c.intervals.rounds}
          </T>
          <T w="heavy" style={{ fontSize: 14, color: '#fff' }}>
            {brisk ? 'Brisk pace' : 'Easy pace'} · {mmss(left)} left
          </T>
        </View>
      ) : (
        <View style={[styles.coach, { backgroundColor: C.lime }]}>
          <T w="heavy" style={{ fontSize: 14 }}>
            Intervals done!
          </T>
        </View>
      );
  }

  // ---- main numbers per sport ----
  let main: ReactNode;
  if (sport === 'walk') {
    const today = stepsOn(state, todayKey()) + live.steps;
    const pct = Math.min(100, (today / state.goal) * 100);
    main = (
      <View style={{ gap: 10 }}>
        <View style={styles.bigRow}>
          <View>
            <T style={{ fontSize: 13, color: th.sub }}>Steps this walk</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {fmt(live.steps)}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: 13, color: th.sub }}>Today</T>
            <T w="heavy" style={{ fontSize: 18, color: th.fg }}>
              {fmt(today)} <T style={{ fontSize: 12, color: th.sub }}>/ {fmt(state.goal)}</T>
            </T>
          </View>
        </View>
        <TickBar pct={pct} />
        <View style={styles.row3}>
          {tile('Time', mmss(live.secs))}
          {tile('Distance', (live.meters / 1000).toFixed(2), 'km')}
          {live.hr ? tile('Heart rate', String(live.hr), 'bpm', C.pinkSoft, C.pinkInk) : tile('Calories', fmt(kcal), 'kcal')}
        </View>
      </View>
    );
  } else if (sport === 'run') {
    const cur = live.speed > 0.5 ? mmss(1000 / live.speed) : pace(live.secs, live.meters);
    const cadence = live.secs > 20 ? Math.round((live.steps / live.secs) * 60) : 0;
    main = (
      <View style={{ gap: 10 }}>
        <View style={styles.bigRow}>
          <View>
            <T style={{ fontSize: 13, color: th.sub }}>Current pace</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {cur}
              <T style={{ fontSize: 16, color: th.sub }}> /km</T>
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: 13, color: th.sub }}>Distance</T>
            <T w="heavy" style={{ fontSize: 26, color: th.fg }}>
              {(live.meters / 1000).toFixed(2)} <T style={{ fontSize: 14, color: th.fg }}>km</T>
            </T>
          </View>
        </View>
        <View style={styles.row3}>
          {tile('Time', mmss(live.secs))}
          {tile('Cadence', cadence ? String(cadence) : '–', 'spm')}
          {tile('Calories', fmt(kcal))}
        </View>
        {live.hr ? (
          <View style={[styles.panel, { backgroundColor: th.tile }]}>
            <View style={styles.between}>
              <T w="heavy" style={{ color: th.fg, fontSize: 13 }}>
                Heart rate · {live.hr} bpm
              </T>
              <T w="heavy" style={{ color: C.lime, fontSize: 13 }}>
                Zone {zoneOf(live.hr)} · {ZONES[zoneOf(live.hr)]}
              </T>
            </View>
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 10, height: 10 }}>
              {[1, 2, 3, 4, 5].map((z) => (
                <View key={z} style={{ flex: 1, borderRadius: 99, backgroundColor: z === zoneOf(live.hr!) ? C.lime : '#4A4A66' }} />
              ))}
            </View>
          </View>
        ) : null}
        {live.splits.length ? (
          <View style={[styles.panel, { backgroundColor: th.tile, gap: 6 }]}>
            <T w="heavy" style={{ color: th.fg, fontSize: 13 }}>
              Splits
            </T>
            {live.splits.slice(-3).map((tAt, i, arr) => {
              const idx = live.splits.length - arr.length + i;
              const prev = idx ? live.splits[idx - 1] : 0;
              const secs = tAt - prev;
              const all = live.splits.map((x, j) => x - (j ? live.splits[j - 1] : 0));
              const best = secs === Math.min(...all);
              return (
                <View key={idx} style={[styles.between, { alignItems: 'center', gap: 10 }]}>
                  <T style={{ color: th.sub, width: 40 }}>{idx + 1} km</T>
                  <View style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: best ? C.lime : C.purple, maxWidth: `${Math.max(30, Math.min(100, (Math.min(...all) / secs) * 100))}%` }} />
                  <T w="heavy" style={{ color: best ? C.lime : th.fg }}>
                    {mmss(secs)}
                  </T>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  } else if (sport === 'cycle') {
    const kmh = live.speed > 0 ? live.speed * 3.6 : 0;
    const arc = Math.PI * 60;
    main = (
      <View style={{ gap: 10 }}>
        <View style={[styles.bigRow, { alignItems: 'center' }]}>
          <View style={{ width: 150, height: 96 }}>
            <Svg width={150} height={96} style={StyleSheet.absoluteFill}>
              <Path d="M15 85 A60 60 0 0 1 135 85" fill="none" stroke={C.orangeSoft} strokeWidth={14} strokeLinecap="round" />
              <Path d="M15 85 A60 60 0 0 1 135 85" fill="none" stroke={C.orange} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${Math.min(1, kmh / 40) * arc} 400`} />
            </Svg>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' }}>
              <T w="heavy" style={{ fontSize: 30, lineHeight: 34 }}>
                {kmh.toFixed(1)}
              </T>
              <T style={{ fontSize: 11, color: C.orangeInk }}>km/h</T>
            </View>
          </View>
          <View style={{ flex: 1, gap: 6, marginLeft: 16 }}>
            {[
              ['Distance', `${(live.meters / 1000).toFixed(2)} km`],
              ['Time', mmss(live.secs)],
              ['Avg speed', `${speedKmh(live.secs, live.meters).toFixed(1)} km/h`],
              ['Climb', `${Math.round(live.climbM)} m`],
            ].map(([a, b]) => (
              <View key={a} style={styles.between}>
                <T style={{ fontSize: 13, color: th.sub }}>{a}</T>
                <T w="heavy" style={{ fontSize: 13 }}>
                  {b}
                </T>
              </View>
            ))}
          </View>
        </View>
        {live.hr ? tile('Heart rate', String(live.hr), 'bpm', C.pinkSoft, C.pinkInk) : null}
      </View>
    );
  } else {
    main = (
      <View style={{ gap: 10 }}>
        <View style={styles.bigRow}>
          <View>
            <T style={{ fontSize: 13, color: th.sub }}>Laps</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {live.laps}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: 13, color: th.sub }}>Distance · {state.poolM} m pool</T>
            <T w="heavy" style={{ fontSize: 26 }}>
              {fmt(live.meters)} <T style={{ fontSize: 14 }}>m</T>
            </T>
          </View>
        </View>
        <View style={styles.row3}>
          {tile('Time', mmss(live.secs))}
          {tile('Pace', swimPace(live.secs, live.meters), '/100m')}
          {tile('Calories', fmt(kcal))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove a lap" onPress={() => addLap(-1)} style={[styles.lapMinus]}>
            <T w="heavy" style={{ fontSize: 22, color: C.skyInk }}>
              −1
            </T>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              addLap(1);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            }}
            style={({ pressed }) => [styles.lapBtn, pressed && { transform: [{ scale: 0.98 }] }]}>
            <PlusIcon size={24} />
            <T w="heavy" style={{ color: '#fff', fontSize: 22 }}>
              1 lap
            </T>
          </Pressable>
        </View>
      </View>
    );
  }

  const note =
    sport === 'swim'
      ? 'Tap +1 lap each time you reach the wall. The phone can’t track you in the water, so a watch is the easiest way to count laps.'
      : confirm
        ? 'Nothing recorded yet. Tap stop again to end without saving.'
        : demo
          ? 'Demo mode: no step counter or GPS is available, so movement is simulated. Fast-forward speeds it up.'
          : live.gps === 'denied'
            ? 'Location is off, so there’s no route. Distance comes from your steps.'
            : live.gps === 'on'
              ? 'Recording your route, also with the screen off. Stop moving for a few seconds and you’ll rest.'
              : 'Counting your steps.';

  return (
    <View style={{ flex: 1, backgroundColor: th.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, paddingHorizontal: 12, gap: 14 }}>
        <View>
          <SportScene sport={sport} height={stageH} resting={resting} fast={live.fast} />
          <View style={styles.stageTop}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back, the workout keeps going" onPress={() => router.back()} style={styles.round}>
              <ChevronDownIcon color={C.ink} />
            </Pressable>
            <View style={[styles.chip, { backgroundColor: resting ? C.ink : th.accent }]}>
              <View style={[styles.chipDot, { backgroundColor: resting ? '#8EC5FF' : C.lime }]} />
              <T w="heavy" style={{ color: '#fff', fontSize: 13 }}>
                {stateLabel}
              </T>
            </View>
          </View>
          {coach ? <View style={styles.coachWrap}>{coach}</View> : null}
        </View>

        <View style={{ paddingHorizontal: 8, gap: 12 }}>
          {main}
          {chalHere && !c.intervals ? (
            <View style={[styles.panel, { backgroundColor: th.tile }]}>
              <T w="heavy" style={{ fontSize: 13, color: th.fg }}>
                Challenge · {c.title}
              </T>
              <Bar
                pct={
                  (((sport === 'swim' ? live.laps : c.unit === 'km' ? live.meters / 1000 : live.secs / 60) /
                    c.max) *
                    100)
                }
                color={C.lime}
                track={sport === 'run' ? '#4A4A66' : C.line}
              />
            </View>
          ) : null}
          {meta.gps ? (
            <RouteMap route={live.route} height={110} color={meta.color} radius={20} label={live.gps === 'on' ? 'Waiting for GPS… move outside for the best signal.' : 'No route: location is off for this workout.'} />
          ) : null}
        </View>

        <View style={styles.ctrls}>
          {demo ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Speed up the simulation" accessibilityState={{ selected: live.fast }} onPress={toggleFast} style={[styles.side, { backgroundColor: live.fast ? C.lime : th.tile }]}>
              <FastIcon color={live.fast || th.fg !== '#fff' ? C.ink : '#fff'} />
            </Pressable>
          ) : (
            <View style={{ width: 56 }} />
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={live.paused ? 'Resume' : 'Pause'} onPress={togglePause} style={[styles.main, { backgroundColor: th.accent, borderColor: sport === 'run' ? '#3A3460' : th.accent + '33' }]}>
            {live.paused ? <PlayIcon size={30} color="#fff" /> : <PauseIcon color="#fff" />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Finish the workout" onPress={onFinish} style={[styles.side, { backgroundColor: sport === 'run' ? C.lime : C.ink }]}>
            <StopIcon color={sport === 'run' ? C.ink : C.lime} />
          </Pressable>
        </View>
        <T w="semi" style={{ color: th.sub, fontSize: 12, textAlign: 'center', lineHeight: 17, paddingHorizontal: 12 }}>
          {note}
        </T>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stageTop: { position: 'absolute', left: 14, right: 14, top: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8 },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  coachWrap: { position: 'absolute', left: 14, bottom: 14 },
  coach: { borderRadius: 16, paddingHorizontal: 11, paddingVertical: 8 },
  bigRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  big: { fontSize: 54, lineHeight: 58, letterSpacing: -1 },
  row3: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 10 },
  panel: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  lapBtn: { flex: 1, height: 72, borderRadius: 24, backgroundColor: C.sky, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  lapMinus: { width: 72, height: 72, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  ctrls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22, marginTop: 4 },
  side: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  main: { width: 84, height: 84, borderRadius: 42, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
});
