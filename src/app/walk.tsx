import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronDownIcon, ClockIcon, FastIcon, FlameIcon, PauseIcon, PinIcon, PlayIcon, StopIcon } from '@/components/icons';
import { Bar, T } from '@/components/ui';
import { WalkScene } from '@/components/walk-scene';
import { C, F } from '@/constants/theme';
import { fmt, kcal, km, stepsOn, todayKey } from '@/lib/game';
import { DEMO_CADENCE, useStroll } from '@/lib/store';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function Walk() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const { state, session, togglePause, toggleFast, finishWalk, discardWalk } = useStroll();
  const [note, setNote] = useState('');
  const finishing = useRef(false);

  const blink = useSharedValue(1);
  useEffect(() => {
    blink.set(withRepeat(withTiming(0.3, { duration: 600 }), -1, true));
  }, [blink]);
  const dot = useAnimatedStyle(() => ({ opacity: blink.get() }));

  // Leaving with no session (e.g. after Finish) returns to the tabs.
  useEffect(() => {
    if (!session && !finishing.current) router.back();
  }, [session]);
  if (!session) return null;

  const resting = session.paused || session.idle;
  const total = stepsOn(state, todayKey()) + session.steps;
  const pct = Math.min(100, Math.floor((total / state.goal) * 100));
  const stageH = Math.min(400, Math.max(300, winH * 0.44));
  const demo = session.source === 'demo';

  const onFinish = () => {
    if (session.steps === 0) {
      if (note !== 'confirm') {
        setNote('confirm');
        return;
      }
      discardWalk();
      return;
    }
    finishing.current = true;
    const r = finishWalk();
    if (r) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace('/done');
    } else finishing.current = false;
  };

  const restLabel = session.paused ? 'Paused' : 'Resting';
  const sub = resting ? `${restLabel.toLowerCase()} · ${mmss(session.restSecs)}` : 'steps this walk';
  const left = total >= state.goal ? 'Goal reached! Every extra step is bonus XP.' : `${fmt(state.goal - total)} steps to go${resting ? ' · catch your breath' : ' · keep it up!'}`;

  return (
    <View style={{ flex: 1, backgroundColor: C.forest }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20, paddingHorizontal: 12, gap: 12 }}>
        <View>
          <WalkScene height={stageH} resting={resting} stepSecs={demo && session.fast ? 0.45 : 1 / DEMO_CADENCE} scrollSecs={demo && session.fast ? 7 : 16} />
          <View style={styles.stageTop}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back to home, the walk keeps going" onPress={() => router.back()} style={styles.round}>
              <ChevronDownIcon />
            </Pressable>
            <View style={styles.chip}>
              <Animated.View style={[styles.dot, { backgroundColor: resting ? '#8EC5FF' : '#7CF08A' }, !resting && dot]} />
              <T style={{ color: '#fff', fontFamily: F.bodyBlack, fontSize: 13 }}>{resting ? restLabel : 'Walking'}</T>
            </View>
          </View>
        </View>

        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <T display style={{ color: '#fff', fontSize: 68, lineHeight: 72 }}>
            {fmt(session.steps)}
          </T>
          <T style={{ color: C.softText, fontFamily: F.bodyBold }}>{sub}</T>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 4 }}>
          <Tile icon={<ClockIcon size={20} color="#FFC93C" />} value={mmss(session.secs)} label="active time" />
          <Tile icon={<PinIcon size={20} color="#6AB7FF" />} value={km(state, session.steps).toFixed(2)} label="km" />
          <Tile icon={<FlameIcon size={20} color="#FF8A5B" />} value={fmt(kcal(state, session.steps))} label="kcal" />
        </View>

        <View style={styles.goal}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T style={{ color: '#fff', fontFamily: F.bodyBlack, fontSize: 13 }}>Daily goal · {fmt(state.goal)} steps</T>
            <T style={{ color: C.lime, fontFamily: F.bodyBlack, fontSize: 13 }}>{pct}%</T>
          </View>
          <Bar pct={pct} color={C.lime} track={C.mossLine} />
          <T style={{ color: C.softText, fontSize: 12, marginTop: 6 }}>{left}</T>
        </View>

        <View style={styles.ctrls}>
          {demo ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Speed up the step simulation"
              accessibilityState={{ selected: session.fast }}
              onPress={toggleFast}
              style={[styles.side, session.fast && { backgroundColor: C.sun }]}>
              <FastIcon color={session.fast ? C.ink : '#fff'} />
            </Pressable>
          ) : (
            <View style={{ width: 54 }} />
          )}
          <Pressable accessibilityRole="button" accessibilityLabel={session.paused ? 'Keep walking' : 'Pause the walk'} onPress={togglePause} style={styles.main}>
            {session.paused ? <PlayIcon size={30} color={C.forest} /> : <PauseIcon />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Finish walk" onPress={onFinish} style={[styles.side, { backgroundColor: C.stop }]}>
            <StopIcon />
          </Pressable>
        </View>

        {note === 'confirm' ? (
          <T style={styles.note}>No steps yet. Tap the stop button again to end this walk without saving it.</T>
        ) : demo ? (
          <T style={styles.note}>Demo mode: this device has no step counter Stroll can use (or access was refused), so steps are simulated at a calm walking pace. Fast-forward speeds it up.</T>
        ) : (
          <T style={styles.note}>Counting your real steps. Stand still for a few seconds and your walker sits down to rest.</T>
        )}
      </ScrollView>
    </View>
  );
}

function Tile({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <View style={styles.tile}>
      {icon}
      <T display style={{ color: '#fff', fontSize: 22, lineHeight: 26 }}>
        {value}
      </T>
      <T style={{ color: C.softText, fontSize: 11, fontFamily: F.bodyBold }}>{label}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  stageTop: { position: 'absolute', left: 14, right: 14, top: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(19,61,34,0.5)', alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(19,61,34,0.6)', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  tile: { flex: 1, backgroundColor: C.moss, borderRadius: 18, paddingVertical: 10, alignItems: 'center' },
  goal: { backgroundColor: C.moss, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, marginHorizontal: 4 },
  ctrls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 26, marginTop: 4 },
  side: { width: 54, height: 54, borderRadius: 27, backgroundColor: C.moss, alignItems: 'center', justifyContent: 'center' },
  main: { width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: C.mossLine, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  note: { color: C.softText, fontSize: 12, textAlign: 'center', lineHeight: 17, paddingHorizontal: 8 },
});
