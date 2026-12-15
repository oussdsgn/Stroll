import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pedometer } from 'expo-sensors';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { readHealthSteps, requestHealthSteps } from './health';
import { applyWalk, blankState, dayKey, lastDays, settleQuests, type StrollState, type WalkResult } from './game';

const KEY = 'stroll-state-v1';
/** Steps per second at an easy walking pace (~100 a minute), used only in demo mode. */
export const DEMO_CADENCE = 1.68;
/** With a real step sensor, this long without a new step means the walker is resting. */
const IDLE_AFTER_MS = 10_000;

export type StepSource = 'sensor' | 'demo';

export type Session = {
  source: StepSource;
  steps: number;
  /** Active walking seconds. */
  secs: number;
  /** Seconds spent resting (paused or standing still). */
  restSecs: number;
  /** The walker tapped Pause. Steps are not counted while paused. */
  paused: boolean;
  /** No steps for a while: shown as resting, steps still count when they resume. */
  idle: boolean;
  /** Demo mode only: simulate 12× faster. */
  fast: boolean;
};

type Ctx = {
  ready: boolean;
  state: StrollState;
  update: (fn: (s: StrollState) => StrollState) => void;
  session: Session | null;
  startWalk: () => Promise<void>;
  togglePause: () => void;
  toggleFast: () => void;
  finishWalk: () => WalkResult | null;
  discardWalk: () => void;
  lastResult: WalkResult | null;
  clearResult: () => void;
  requestStepPermission: () => Promise<boolean>;
  /** Re-reads the phone's step history (iOS Pedometer / Android Health Connect). */
  refreshHistory: () => Promise<void>;
};

const StoreContext = createContext<Ctx | null>(null);

export function useStroll(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStroll must be used inside <StrollProvider>');
  return ctx;
}

async function sensorReady(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (!(await Pedometer.isAvailableAsync())) return false;
    const p = await Pedometer.getPermissionsAsync();
    return p.granted;
  } catch {
    return false;
  }
}

export function StrollProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<StrollState>(blankState);
  const [session, setSession] = useState<Session | null>(null);
  const [lastResult, setLastResult] = useState<WalkResult | null>(null);

  // ---- persistence -------------------------------------------------------
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...blankState(), ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [state, ready]);

  const update = useCallback((fn: (s: StrollState) => StrollState) => setState(fn), []);

  // ---- the phone's own step history for the last 7 days --------------------
  // iOS: Core Motion via the Pedometer. Android: Health Connect (when the user allowed it).
  const syncHistory = useCallback(async () => {
    const days = lastDays(7);
    let counts: Record<string, number> = {};
    if (Platform.OS === 'ios') {
      if (!(await sensorReady())) return;
      for (const k of days) {
        const start = new Date(`${k}T00:00:00`);
        const end = new Date(Math.min(start.getTime() + 86_400_000, Date.now()));
        try {
          counts[k] = (await Pedometer.getStepCountAsync(start, end)).steps;
        } catch {}
      }
    } else if (Platform.OS === 'android') {
      counts = await readHealthSteps(days);
    }
    if (!Object.keys(counts).length) return;
    setState((prev) => {
      const next: StrollState = { ...prev, days: { ...prev.days } };
      for (const [k, steps] of Object.entries(counts)) {
        const d = next.days[k] ?? { walkSteps: 0, secs: 0 };
        next.days[k] = { ...d, deviceSteps: Math.max(d.deviceSteps ?? 0, steps) };
      }
      return settleQuests(next);
    });
  }, []);
  useEffect(() => {
    if (!ready) return;
    // Deferred so the read happens after this render settles.
    const first = setTimeout(syncHistory, 0);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && syncHistory());
    return () => {
      clearTimeout(first);
      sub.remove();
    };
  }, [ready, syncHistory]);

  const requestStepPermission = useCallback(async () => {
    if (Platform.OS === 'web') return false;
    try {
      if (!(await Pedometer.isAvailableAsync())) return false;
      const r = await Pedometer.requestPermissionsAsync();
      // Android: also offer Health Connect, so steps walked outside the app count too.
      if (Platform.OS === 'android') await requestHealthSteps();
      if (r.granted) syncHistory();
      return r.granted;
    } catch {
      return false;
    }
  }, [syncHistory]);

  // ---- walk session engine ----------------------------------------------
  const lastStepAt = useRef(0);
  const lastRaw = useRef(0);
  const lastTick = useRef(0);
  const carry = useRef(0);

  const startWalk = useCallback(async () => {
    if (session) return;
    let source: StepSource = 'demo';
    if (await sensorReady()) source = 'sensor';
    else if (await requestStepPermission()) source = 'sensor';
    lastStepAt.current = Date.now();
    lastRaw.current = 0;
    lastTick.current = Date.now();
    carry.current = 0;
    setLastResult(null);
    setSession({ source, steps: 0, secs: 0, restSecs: 0, paused: false, idle: false, fast: false });
  }, [session, requestStepPermission]);

  const active = session !== null;
  const source = session?.source;

  // Real steps from the phone's step counter.
  useEffect(() => {
    if (!active || source !== 'sensor') return;
    const sub = Pedometer.watchStepCount((r) => {
      const delta = Math.max(0, r.steps - lastRaw.current);
      lastRaw.current = r.steps;
      if (!delta) return;
      setSession((s) => {
        if (!s || s.paused) return s;
        lastStepAt.current = Date.now();
        return { ...s, steps: s.steps + delta, idle: false };
      });
    });
    return () => sub.remove();
  }, [active, source]);

  // Clock: active time, rest time, idle detection, and demo steps.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1, (now - lastTick.current) / 1000);
      lastTick.current = now;
      setSession((s) => {
        if (!s) return s;
        if (s.paused) return { ...s, restSecs: s.restSecs + dt };
        if (s.source === 'sensor') {
          const idle = now - lastStepAt.current > IDLE_AFTER_MS;
          return idle ? { ...s, idle: true, restSecs: s.restSecs + dt } : { ...s, idle: false, secs: s.secs + dt };
        }
        const mult = s.fast ? 12 : 1;
        carry.current += dt * mult * DEMO_CADENCE * (0.93 + Math.random() * 0.14);
        const add = Math.floor(carry.current);
        carry.current -= add;
        return { ...s, steps: s.steps + add, secs: s.secs + dt * mult };
      });
    }, 250);
    return () => clearInterval(id);
  }, [active]);

  const togglePause = useCallback(() => {
    setSession((s) => {
      if (!s) return s;
      if (s.paused) lastStepAt.current = Date.now();
      return { ...s, paused: !s.paused, idle: false };
    });
  }, []);
  const toggleFast = useCallback(() => setSession((s) => (s ? { ...s, fast: !s.fast } : s)), []);
  const discardWalk = useCallback(() => setSession(null), []);

  const finishWalk = useCallback((): WalkResult | null => {
    if (!session || session.steps === 0) {
      setSession(null);
      return null;
    }
    const { next, result } = applyWalk(state, session.steps, session.secs);
    setState(next);
    setSession(null);
    setLastResult(result);
    return result;
  }, [session, state]);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      state,
      update,
      session,
      startWalk,
      togglePause,
      toggleFast,
      finishWalk,
      discardWalk,
      lastResult,
      clearResult: () => setLastResult(null),
      requestStepPermission,
      refreshHistory: syncHistory,
    }),
    [ready, state, update, session, startWalk, togglePause, toggleFast, finishWalk, discardWalk, lastResult, requestStepPermission, syncHistory],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const todayStr = () => dayKey(Date.now());
