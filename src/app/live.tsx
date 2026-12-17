import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { ChevronDownIcon, FastIcon, HandIcon, PauseIcon, PlayIcon, PlusIcon, StopIcon } from '@/components/icons';
import { RealMap } from '@/components/real-map';
import { RouteMap } from '@/components/route-map';
import { SportScene } from '@/components/sport-scene';
import { Bar, T } from '@/components/ui';
import { C, G, R, TYPE } from '@/constants/theme';
import { challengeFor, fmt, mmss, pace, sessionKcal, speedKmh, SPORTS, stepsOn, swimPace, todayKey } from '@/lib/game';
import { useSocial } from '@/lib/social-context';
import { useStroll } from '@/lib/store';
import { useNow } from '@/lib/use-now';

// Each sport's glass: the sheet tone, text colours, inner tiles and the pause button.
const THEME = {
  walk: { bg: C.grass, sheet: 'sheet', fg: C.ink, sub: C.muted, tile: G.frost, rim: G.rim, main: 'purple', mainFg: C.white },
  run: { bg: C.night, sheet: 'darkSheet', fg: C.white, sub: C.inkOnNight, tile: G.frostDark, rim: G.rimDark, main: 'lime', mainFg: C.ink },
  cycle: { bg: C.grass, sheet: 'sheet', fg: C.ink, sub: C.muted, tile: G.frost, rim: G.rim, main: 'purple', mainFg: C.white },
  swim: { bg: C.pool, sheet: 'sheet', fg: C.ink, sub: C.skyInk, tile: G.frost, rim: G.rim, main: 'sky', mainFg: C.white },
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
  const [bigMap, setBigMap] = useState(false);
  const { lastCheer } = useSocial();
  const clock = useNow(1000);
  const cheer = lastCheer && clock - lastCheer.receivedAt < 8000 ? lastCheer.cheer : null;
  const leaving = useRef(false);

  useEffect(() => {
    if (!live && !leaving.current) router.back();
  }, [live]);
  if (!live) return null;

  const sport = live.sport;
  const th = THEME[sport];
  const meta = SPORTS[sport];
  const resting = live.paused || live.idle;
  const stageH = Math.round(winH * (sport === 'swim' ? 0.5 : sport === 'cycle' ? 0.56 : 0.6));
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
    <View style={[styles.tile, { backgroundColor: tint ?? th.tile, borderColor: th.rim }]}>
      <T style={{ fontSize: TYPE.micro, color: ink ?? th.sub }}>{label}</T>
      <T w="heavy" style={{ fontSize: TYPE.stat, color: tint ? C.ink : th.fg }}>
        {value}
        {unit ? <T style={{ fontSize: TYPE.micro, color: tint ? C.ink : th.fg }}> {unit}</T> : null}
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
        <Glass tone={brisk ? 'purple' : 'dark'} radius={R.md} style={styles.coach}>
          <T style={{ fontSize: TYPE.micro, color: C.lavender }}>
            Challenge, round {round + 1} of {c.intervals.rounds}
          </T>
          <T w="heavy" style={{ fontSize: TYPE.body, color: C.white }}>
            {brisk ? 'Brisk pace' : 'Easy pace'} · {mmss(left)} left
          </T>
        </Glass>
      ) : (
        <Glass tone="lime" radius={R.md} style={styles.coach}>
          <T w="heavy" style={{ fontSize: TYPE.body }}>
            Intervals done!
          </T>
        </Glass>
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
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Steps this walk</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {fmt(live.steps)}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Today</T>
            <T w="heavy" style={{ fontSize: TYPE.heading, color: th.fg }}>
              {fmt(today)} <T style={{ fontSize: TYPE.label, color: th.sub }}>/ {fmt(state.goal)}</T>
            </T>
          </View>
        </View>
        <Bar pct={pct} height={12} color={C.purple} track={G.track} style={{ marginTop: 0 }} />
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
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Current pace</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {cur}
              <T style={{ fontSize: TYPE.heading, color: th.sub }}> /km</T>
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Distance</T>
            <T w="heavy" style={{ fontSize: TYPE.title, color: th.fg }}>
              {(live.meters / 1000).toFixed(2)} <T style={{ fontSize: TYPE.body, color: th.fg }}>km</T>
            </T>
          </View>
        </View>
        <View style={styles.row3}>
          {tile('Time', mmss(live.secs))}
          {tile('Cadence', cadence ? String(cadence) : '–', 'spm')}
          {tile('Calories', fmt(kcal))}
        </View>
        {live.hr ? (
          <View style={[styles.panel, { backgroundColor: th.tile, borderColor: th.rim }]}>
            <View style={styles.between}>
              <T w="heavy" style={{ color: th.fg, fontSize: TYPE.body }}>
                Heart rate · {live.hr} bpm
              </T>
              <T w="heavy" style={{ color: C.lime, fontSize: TYPE.body }}>
                Zone {zoneOf(live.hr)} · {ZONES[zoneOf(live.hr)]}
              </T>
            </View>
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 10, height: 10 }}>
              {[1, 2, 3, 4, 5].map((z) => (
                <View key={z} style={{ flex: 1, borderRadius: R.pill, backgroundColor: z === zoneOf(live.hr!) ? C.lime : '#4A4A66' }} />
              ))}
            </View>
          </View>
        ) : null}
        {live.splits.length ? (
          <View style={[styles.panel, { backgroundColor: th.tile, borderColor: th.rim, gap: 6 }]}>
            <T w="heavy" style={{ color: th.fg, fontSize: TYPE.body }}>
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
                  <View style={{ flex: 1, height: 8, borderRadius: R.pill, backgroundColor: best ? C.lime : C.purple, maxWidth: `${Math.max(30, Math.min(100, (Math.min(...all) / secs) * 100))}%` }} />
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
              <Path d="M15 85 A60 60 0 0 1 135 85" fill="none" stroke="rgba(240,138,62,0.22)" strokeWidth={14} strokeLinecap="round" />
              <Path d="M15 85 A60 60 0 0 1 135 85" fill="none" stroke={C.orange} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${Math.min(1, kmh / 40) * arc} 400`} />
            </Svg>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 2, alignItems: 'center' }}>
              <T w="heavy" style={{ fontSize: TYPE.title, lineHeight: 34 }}>
                {kmh.toFixed(1)}
              </T>
              <T style={{ fontSize: TYPE.micro, color: C.orangeInk }}>km/h</T>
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
                <T style={{ fontSize: TYPE.body, color: th.sub }}>{a}</T>
                <T w="heavy" style={{ fontSize: TYPE.body }}>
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
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Laps</T>
            <T w="heavy" style={[styles.big, { color: th.fg }]}>
              {live.laps}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T style={{ fontSize: TYPE.body, color: th.sub }}>Distance · {state.poolM} m pool</T>
            <T w="heavy" style={{ fontSize: TYPE.title }}>
              {fmt(live.meters)} <T style={{ fontSize: TYPE.body }}>m</T>
            </T>
          </View>
        </View>
        <View style={styles.row3}>
          {tile('Time', mmss(live.secs))}
          {tile('Pace', swimPace(live.secs, live.meters), '/100m')}
          {tile('Calories', fmt(kcal))}
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove a lap" onPress={() => addLap(-1)}>
            <Glass radius={R.lg} interactive style={styles.lapMinus}>
              <T w="heavy" style={{ fontSize: TYPE.stat, color: C.skyInk }}>
                −1
              </T>
            </Glass>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a lap"
            onPress={() => {
              addLap(1);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            }}
            style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.98 }] }]}>
            <Glass tone="sky" radius={R.lg} interactive style={styles.lapBtn}>
              <PlusIcon size={24} />
              <T w="heavy" style={{ color: C.white, fontSize: TYPE.stat }}>
                1 lap
              </T>
            </Glass>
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

  const sheetTop = stageH - 34;
  return (
    <GlassScreen
      bg={th.bg}
      backdrop={
        <>
          {sport === 'swim' ? <View style={[StyleSheet.absoluteFill, { backgroundColor: C.pool }]} /> : sport === 'run' ? null : <BlurredPark shift={0.2} />}
          <SportScene sport={sport} height={stageH} resting={resting} fast={live.fast} radius={0} night={sport === 'run'} />
        </>
      }>
      <View style={[styles.stageTop, { top: insets.top + 10 }]}>
        <GlassButton label="Back, the workout keeps going" tone={sport === 'run' ? 'dark' : 'light'} onPress={() => router.back()}>
          <ChevronDownIcon color={sport === 'run' ? C.white : C.ink} />
        </GlassButton>
        <Glass tone={sport === 'run' ? 'dark' : 'light'} radius={R.pill} style={styles.chip}>
          <View style={[styles.chipDot, { backgroundColor: resting ? '#8EC5FF' : sport === 'run' ? C.lime : sport === 'swim' ? '#1D8FCB' : '#7FB51E' }]} />
          <T w="heavy" style={{ color: th.fg, fontSize: TYPE.body }}>
            {stateLabel}
          </T>
        </Glass>
      </View>
      <View style={[styles.stageRow, { top: insets.top + 68 }]} pointerEvents="box-none">
        <View style={{ flex: 1, alignItems: 'flex-start' }}>{coach}</View>
        {meta.gps ? (
          <Pressable accessibilityRole="button" accessibilityLabel={bigMap ? 'Close the route map' : 'Open the route map'} onPress={() => setBigMap((v) => !v)}>
            <Glass tone={sport === 'run' ? 'dark' : 'light'} radius={R.md} interactive style={{ padding: 4 }}>
              <RouteMap route={live.route} height={60} width={60} color={meta.color} radius={R.md} label="" />
            </Glass>
          </Pressable>
        ) : null}
      </View>
      {bigMap && meta.gps ? (
        <Glass tone={sport === 'run' ? 'dark' : 'light'} radius={R.lg} style={[styles.bigMap, { top: insets.top + 148, height: Math.max(160, sheetTop - insets.top - 164) }]}>
          <RealMap route={live.route} follow interactive height={Math.max(150, sheetTop - insets.top - 174)} color={meta.color} radius={R.md} label={live.gps === 'on' ? 'Waiting for GPS… move outside for the best signal.' : 'No route: location is off for this workout.'} />
        </Glass>
      ) : null}

      {cheer ? (
        <View style={[styles.cheerWrap, { top: sheetTop - 64 }]} pointerEvents="none" accessibilityLiveRegion="polite">
          <Glass tone="lime" radius={R.pill} style={styles.cheer}>
            <HandIcon size={18} color={C.ink} />
            <T w="heavy">{cheer.first_name} cheered you on</T>
          </Glass>
        </View>
      ) : null}
      <Glass tone={th.sheet} radius={R.sheet} style={[styles.sheet, { top: sheetTop }]}>
        <ScrollView contentContainerStyle={{ paddingTop: 20, paddingBottom: insets.bottom + 20, paddingHorizontal: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
          {main}
          {chalHere && !c.intervals ? (
            <View style={[styles.panel, { backgroundColor: th.tile, borderColor: th.rim }]}>
              <T w="heavy" style={{ fontSize: TYPE.body, color: th.fg }}>
                Challenge: {c.title}
              </T>
              <Bar pct={((sport === 'swim' ? live.laps : c.unit === 'km' ? live.meters / 1000 : live.secs / 60) / c.max) * 100} color={sport === 'run' ? C.lime : C.purple} track={sport === 'run' ? G.trackDark : G.track} />
            </View>
          ) : null}
          <View style={styles.ctrls}>
            {demo ? (
              <GlassButton label="Speed up the simulation" size={58} tone={live.fast ? 'lime' : sport === 'run' ? 'dark' : 'light'} onPress={toggleFast}>
                <FastIcon color={live.fast || sport !== 'run' ? C.ink : C.white} />
              </GlassButton>
            ) : (
              <View style={{ width: 58 }} />
            )}
            <GlassButton label={live.paused ? 'Resume' : 'Pause'} size={84} tone={th.main} onPress={togglePause}>
              {live.paused ? <PlayIcon size={30} color={th.mainFg} /> : <PauseIcon color={th.mainFg} />}
            </GlassButton>
            <Pressable accessibilityRole="button" accessibilityLabel="Finish the workout" onPress={onFinish} style={({ pressed }) => [styles.stop, sport === 'run' && styles.stopOnNight, pressed && { transform: [{ scale: 0.94 }] }]}>
              <StopIcon color={C.lime} />
            </Pressable>
          </View>
          <T w="semi" style={{ color: th.sub, fontSize: TYPE.label, textAlign: 'center', lineHeight: 17, paddingHorizontal: 8 }}>
            {note}
          </T>
        </ScrollView>
      </Glass>
      <StatusBar style={sport === 'run' ? 'light' : 'dark'} />
    </GlassScreen>
  );
}

const styles = StyleSheet.create({
  stopOnNight: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)' }, // keeps 3:1 against the night sheet
  cheerWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  cheer: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  stageTop: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stageRow: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  chipDot: { width: 9, height: 9, borderRadius: R.pill },
  coach: { paddingHorizontal: 14, paddingVertical: 10 },
  bigMap: { position: 'absolute', left: 16, right: 16, padding: 4 },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  bigRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  big: { fontSize: TYPE.display, lineHeight: 56, letterSpacing: -1.5 },
  row3: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1 },
  panel: { borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  lapBtn: { height: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  lapMinus: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  ctrls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 24, marginTop: 2 },
  stop: { width: 58, height: 58, borderRadius: R.pill, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
});
