import AsyncStorage from '@react-native-async-storage/async-storage';
import { Pedometer } from 'expo-sensors';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import {
  applySession,
  lastDays,
  migrate,
  sessionKcal,
  settleQuests,
  SPORTS,
  type Plan,
  type Session,
  type Sport,
  type StrollState,
  type WorkoutResult,
} from './game';
import { downsample, haversine, onFixes, startRoute, stopRoute, type Fix, type GpsState } from './gps';
import { readHealthSteps, readHeartRate, requestHealthSteps } from './health';
import { cancelReminder, scheduleReminder } from './reminders';

const KEY = 'stroll-state-v1';

/** Demo-mode speeds when the phone gives no steps or GPS (web, simulator, access refused). */
const DEMO: Record<Sport, { steps: number; mps: number }> = {
  walk: { steps: 1.68, mps: 1.3 },
  run: { steps: 2.7, mps: 2.9 },
  cycle: { steps: 0, mps: 6.5 },
  swim: { steps: 0, mps: 0 },
};
/** Without new steps or movement for this long, the athlete is shown resting. */
const IDLE_MS = 12_000;

export type Live = {
  sport: Sport;
  start: number;
  secs: number;
  restSecs: number;
  paused: boolean;
  idle: boolean;
  steps: number;
  meters: number;
  gpsMeters: number;
  laps: number;
  climbM: number;
  route: [number, number][];
  /** Current speed from GPS in m/s. */
  speed: number;
  hr: number | null;
  stepSource: 'sensor' | 'demo' | 'none';
  gps: GpsState;
  fast: boolean;
  /** Elapsed active seconds when each whole kilometre was reached. */
  splits: number[];
};

/** Records a split each time the distance passes another whole kilometre. */
function withSplits(s: Live): Live {
  const km = Math.floor(s.meters / 1000);
  if (km <= s.splits.length) return s;
  const splits = s.splits.slice();
  while (splits.length < km) splits.push(s.secs);
  return { ...s, splits };
}

type Ctx = {
  ready: boolean;
  state: StrollState;
  update: (fn: (s: StrollState) => StrollState) => void;
  live: Live | null;
  startWorkout: (sport: Sport) => Promise<void>;
  togglePause: () => void;
  toggleFast: () => void;
  addLap: (n?: number) => void;
  finishWorkout: () => WorkoutResult | null;
  discardWorkout: () => void;
  lastResult: WorkoutResult | null;
  requestStepPermission: () => Promise<boolean>;
  refreshHistory: () => Promise<void>;
  addPlan: (p: Omit<Plan, 'id' | 'notifId'>) => Promise<void>;
  removePlan: (id: string) => void;
};

const StoreContext = createContext<Ctx | null>(null);
export function useStroll(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStroll must be used inside <StrollProvider>');
  return ctx;
}

async function stepSensorReady(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await Pedometer.isAvailableAsync()) && (await Pedometer.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function StrollProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<StrollState>(() => migrate(null));
  const [live, setLive] = useState<Live | null>(null);
  const [lastResult, setLastResult] = useState<WorkoutResult | null>(null);

  // ---- persistence -------------------------------------------------------
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => setState(migrate(raw ? JSON.parse(raw) : null)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [state, ready]);
  const update = useCallback((fn: (s: StrollState) => StrollState) => setState(fn), []);

  // ---- the phone's step history (iOS Pedometer / Android Health Connect) ----
  const syncHistory = useCallback(async () => {
    const days = lastDays(7);
    let counts: Record<string, number> = {};
    if (Platform.OS === 'ios') {
      if (!(await stepSensorReady())) return;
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
      if (Platform.OS === 'android') await requestHealthSteps();
      if (r.granted) syncHistory();
      return r.granted;
    } catch {
      return false;
    }
  }, [syncHistory]);

  // ---- workout engine ----------------------------------------------------------
  const lastMoveAt = useRef(0);
  const lastRaw = useRef(0);
  const lastTick = useRef(0);
  const carry = useRef(0);
  const lastFix = useRef<Fix | null>(null);
  const lastAlt = useRef<number | null>(null);
  const hrAll = useRef<number[]>([]);

  const startWorkout = useCallback(
    async (sport: Sport) => {
      if (live) return;
      const meta = SPORTS[sport];
      let stepSource: Live['stepSource'] = 'none';
      if (meta.steps) stepSource = (await stepSensorReady()) || (await requestStepPermission()) ? 'sensor' : 'demo';
      let gps: GpsState = 'off';
      if (meta.gps && state.routes) gps = await startRoute(`Stroll is recording your ${meta.noun}`);
      if (!meta.steps && meta.gps && gps !== 'on') stepSource = 'demo'; // a ride with no GPS: simulate distance
      lastMoveAt.current = Date.now();
      lastRaw.current = 0;
      lastTick.current = Date.now();
      carry.current = 0;
      lastFix.current = null;
      lastAlt.current = null;
      hrAll.current = [];
      setLastResult(null);
      setLive({ sport, start: Date.now(), secs: 0, restSecs: 0, paused: false, idle: false, steps: 0, meters: 0, gpsMeters: 0, laps: 0, climbM: 0, route: [], speed: 0, hr: null, stepSource, gps, fast: false, splits: [] });
    },
    [live, state.routes, requestStepPermission],
  );

  const active = live !== null;
  const stepSource = live?.stepSource;

  // Steps from the phone's step counter (walks and runs).
  useEffect(() => {
    if (!active || stepSource !== 'sensor') return;
    const sub = Pedometer.watchStepCount((r) => {
      const delta = Math.max(0, r.steps - lastRaw.current);
      lastRaw.current = r.steps;
      if (!delta) return;
      setLive((s) => {
        if (!s || s.paused) return s;
        lastMoveAt.current = Date.now();
        return { ...s, steps: s.steps + delta, idle: false };
      });
    });
    return () => sub.remove();
  }, [active, stepSource]);

  // GPS fixes: distance, speed, climb and the route.
  useEffect(() => {
    if (!active) return;
    return onFixes((fixes) => {
      setLive((s) => {
        if (!s || s.paused) return s;
        let { gpsMeters, climbM } = s;
        let speed = s.speed;
        const route = s.route.slice();
        for (const f of fixes) {
          if (f.acc > 35) continue;
          const prev = lastFix.current;
          if (prev) {
            const d = haversine(prev, f);
            const dt = Math.max(1, (f.t - prev.t) / 1000);
            if (d / dt > 30) continue; // a GPS jump, not real movement
            if (d >= 2) {
              gpsMeters += d;
              speed = f.speed != null && f.speed >= 0 ? f.speed : d / dt;
              if (speed > 0.6) lastMoveAt.current = Date.now();
            }
          }
          if (f.alt != null) {
            if (lastAlt.current != null && f.alt - lastAlt.current > 2) climbM += f.alt - lastAlt.current;
            if (lastAlt.current == null || Math.abs(f.alt - lastAlt.current) > 2) lastAlt.current = f.alt;
          }
          lastFix.current = f;
          route.push([f.lat, f.lon]);
        }
        return { ...s, gpsMeters, climbM, speed, route: route.length > 6000 ? downsample(route, 4000) : route };
      });
    });
  }, [active]);

  // Heart rate from Health Connect (Android, with a watch), every 30 seconds.
  useEffect(() => {
    if (!active || !live) return;
    const from = live.start;
    const poll = async () => {
      const samples = await readHeartRate(from);
      if (!samples.length) return;
      hrAll.current = samples.map((x) => x.bpm);
      setLive((s) => (s ? { ...s, hr: samples[samples.length - 1].bpm } : s));
    };
    const id = setInterval(poll, 30_000);
    const first = setTimeout(poll, 5_000);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
    // live.start is fixed for the life of a workout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // iOS: steps walked while the app was in the background count too.
  useEffect(() => {
    if (!active || stepSource !== 'sensor' || Platform.OS !== 'ios' || !live) return;
    const from = new Date(live.start);
    const sub = AppState.addEventListener('change', async (st) => {
      if (st !== 'active') return;
      try {
        const r = await Pedometer.getStepCountAsync(from, new Date());
        setLive((s) => (s && r.steps > s.steps ? { ...s, steps: r.steps } : s));
      } catch {}
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, stepSource]);

  // Clock: time, rest, idle detection, distance and demo simulation.
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(2, (now - lastTick.current) / 1000);
      lastTick.current = now;
      setLive((s) => {
        if (!s) return s;
        if (s.paused) return { ...s, restSecs: s.restSecs + dt };
        const meta = SPORTS[s.sport];
        let { steps, gpsMeters } = s;
        if (s.stepSource === 'demo' || (s.sport === 'cycle' && s.gps !== 'on')) {
          const mult = s.fast ? 12 : 1;
          const d = DEMO[s.sport];
          carry.current += dt * mult * d.steps * (0.93 + Math.random() * 0.14);
          const add = Math.floor(carry.current);
          carry.current -= add;
          steps += add;
          if (s.gps !== 'on') gpsMeters += dt * mult * d.mps;
          lastMoveAt.current = now;
          const meters = meta.steps && s.gps !== 'on' ? (steps * state.stride) : gpsMeters;
          return withSplits({ ...s, steps, gpsMeters, meters, secs: s.secs + dt * mult, idle: false, speed: d.mps });
        }
        const canIdle = s.sport !== 'swim';
        const idle = canIdle && now - lastMoveAt.current > IDLE_MS;
        const meters =
          s.sport === 'swim'
            ? s.meters
            : meta.steps
              ? Math.max(s.gpsMeters, s.gps === 'on' && s.gpsMeters > 0 ? 0 : steps * state.stride)
              : s.gpsMeters;
        return withSplits(idle ? { ...s, idle, meters, speed: 0, restSecs: s.restSecs + dt } : { ...s, idle, meters, secs: s.secs + dt });
      });
    }, 500);
    return () => clearInterval(id);
  }, [active, state.stride]);

  const togglePause = useCallback(() => {
    setLive((s) => {
      if (!s) return s;
      if (s.paused) {
        lastMoveAt.current = Date.now();
        lastFix.current = null;
      }
      return { ...s, paused: !s.paused, idle: false };
    });
  }, []);
  const toggleFast = useCallback(() => setLive((s) => (s ? { ...s, fast: !s.fast } : s)), []);
  const addLap = useCallback(
    (n = 1) =>
      setLive((s) => {
        if (!s || s.sport !== 'swim') return s;
        const laps = Math.max(0, s.laps + n);
        return { ...s, laps, meters: laps * state.poolM };
      }),
    [state.poolM],
  );
  const discardWorkout = useCallback(() => {
    stopRoute();
    setLive(null);
  }, []);

  const finishWorkout = useCallback((): WorkoutResult | null => {
    stopRoute();
    if (!live) return null;
    const s = live;
    const moved = s.steps > 0 || s.meters > 20 || s.laps > 0 || s.secs > 60;
    if (!moved) {
      setLive(null);
      return null;
    }
    const hr = hrAll.current;
    const session: Session = {
      id: uid(),
      sport: s.sport,
      start: s.start,
      end: Date.now(),
      secs: Math.round(s.secs),
      steps: s.steps,
      meters: Math.round(s.meters),
      laps: s.laps,
      poolM: state.poolM,
      route: downsample(s.route, 1500).map(([a, b]) => [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6]),
      avgHr: hr.length ? Math.round(hr.reduce((a, b) => a + b, 0) / hr.length) : undefined,
      maxHr: hr.length ? Math.max(...hr) : undefined,
      kcal: Math.round(sessionKcal(state, s.sport, s.secs)),
      climbM: Math.round(s.climbM),
    };
    const { next, result } = applySession(state, session);
    setState(next);
    setLive(null);
    setLastResult(result);
    return result;
  }, [live, state]);

  // ---- plans & reminders -------------------------------------------------------------
  const addPlan = useCallback(
    async (p: Omit<Plan, 'id' | 'notifId'>) => {
      const plan: Plan = { ...p, id: uid() };
      if (state.reminders) plan.notifId = await scheduleReminder(plan);
      setState((prev) => ({ ...prev, plans: [...prev.plans, plan].sort((a, b) => a.at - b.at) }));
    },
    [state.reminders],
  );
  const removePlan = useCallback((id: string) => {
    setState((prev) => {
      const p = prev.plans.find((x) => x.id === id);
      cancelReminder(p?.notifId);
      return { ...prev, plans: prev.plans.filter((x) => x.id !== id) };
    });
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      ready,
      state,
      update,
      live,
      startWorkout,
      togglePause,
      toggleFast,
      addLap,
      finishWorkout,
      discardWorkout,
      lastResult,
      requestStepPermission,
      refreshHistory: syncHistory,
      addPlan,
      removePlan,
    }),
    [ready, state, update, live, startWorkout, togglePause, toggleFast, addLap, finishWorkout, discardWorkout, lastResult, requestStepPermission, syncHistory, addPlan, removePlan],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
