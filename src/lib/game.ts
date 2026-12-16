/**
 * Stroll rules: pure functions over the saved state.
 * Four sports. XP: 1 per 10 steps, 25 per km cycled, 2 per lap swum, plus quest rewards.
 * Levels need 500, 1500, 3000, 5000… XP (250·L·(L-1)). An "active day" (for streaks)
 * means reaching the step goal or 30 active minutes in any sport.
 */

export type Sport = 'walk' | 'run' | 'cycle' | 'swim';
export const SPORT_LIST: Sport[] = ['walk', 'run', 'cycle', 'swim'];

export const SPORTS: Record<Sport, { label: string; noun: string; verb: string; color: string; soft: string; ink: string; met: number; gps: boolean; steps: boolean }> = {
  walk: { label: 'Walk', noun: 'walk', verb: 'Walking', color: '#9CCB2F', soft: '#EEF9D6', ink: '#3F5E0A', met: 3.5, gps: true, steps: true },
  run: { label: 'Run', noun: 'run', verb: 'Running', color: '#7B6CF6', soft: '#EEEBFF', ink: '#3F31A8', met: 9.8, gps: true, steps: true },
  cycle: { label: 'Cycle', noun: 'ride', verb: 'Cycling', color: '#F08A3E', soft: '#FFE3CF', ink: '#8A3D0B', met: 7.5, gps: true, steps: false },
  swim: { label: 'Swim', noun: 'swim', verb: 'Swimming', color: '#3AA7E0', soft: '#DFF1FB', ink: '#1D5F80', met: 8.0, gps: false, steps: false },
};

export type DayLog = {
  /** Steps counted during walks and runs started in the app. */
  walkSteps: number;
  /** Steps the phone counted for the whole day (iOS Pedometer / Android Health Connect). */
  deviceSteps?: number;
  /** Active seconds in any sport, from workouts in the app. */
  secs: number;
};

export type Session = {
  id: string;
  sport: Sport;
  start: number;
  end: number;
  /** Active (moving) seconds. */
  secs: number;
  steps: number;
  meters: number;
  laps: number;
  poolM: number;
  /** Downsampled GPS route as [lat, lon] pairs. */
  route: [number, number][];
  avgHr?: number;
  maxHr?: number;
  kcal: number;
  climbM?: number;
};

export type Plan = { id: string; sport: Sport; at: number; title: string; notifId?: string };

export type StrollState = {
  v: 2;
  name: string;
  onboarded: boolean;
  goal: number;
  stride: number;
  weight: number;
  poolM: number;
  routes: boolean;
  reminders: boolean;
  days: Record<string, DayLog>;
  sessions: Session[];
  plans: Plan[];
  /** Quest rewards already paid, keyed "<day or week>:<quest id>", value = XP paid. */
  claimed: Record<string, number>;
};

export const blankState = (): StrollState => ({
  v: 2,
  name: '',
  onboarded: false,
  goal: 10000,
  stride: 0.75,
  weight: 70,
  poolM: 25,
  routes: true,
  reminders: true,
  days: {},
  sessions: [],
  plans: [],
  claimed: {},
});

/** Brings a saved v1 (walking-only) state forward without losing history. */
export function migrate(raw: Record<string, unknown> | null): StrollState {
  const base = blankState();
  if (!raw) return base;
  const s = { ...base, ...raw } as StrollState;
  s.v = 2;
  s.sessions = Array.isArray(s.sessions) ? s.sessions : [];
  s.plans = Array.isArray(s.plans) ? s.plans : [];
  s.days = s.days ?? {};
  s.claimed = s.claimed ?? {};
  return s;
}

const DAY = 86_400_000;
export function dayKey(t: number | Date): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const todayKey = () => dayKey(Date.now());
export const keyToDate = (k: string) => new Date(`${k}T12:00:00`);
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');

export function stepsOn(s: StrollState, k: string): number {
  const d = s.days[k];
  return d ? Math.max(d.walkSteps || 0, d.deviceSteps || 0) : 0;
}
export const secsOn = (s: StrollState, k: string) => s.days[k]?.secs || 0;
export const stepKm = (s: StrollState, steps: number) => (steps * s.stride) / 1000;
export const sessionKcal = (s: StrollState, sport: Sport, secs: number) => (SPORTS[sport].met * s.weight * secs) / 3600;
export const sessionsOn = (s: StrollState, k: string) => s.sessions.filter((x) => dayKey(x.start) === k);

/** Calories for a day: walking steps plus cycling and swimming workouts. */
export function kcalOn(s: StrollState, k: string): number {
  const stepK = stepsOn(s, k) * 0.0005 * s.weight;
  const other = sessionsOn(s, k)
    .filter((x) => !SPORTS[x.sport].steps)
    .reduce((a, x) => a + x.kcal, 0);
  return stepK + other;
}
/** Distance for a day: steps × stride, plus cycling and swimming distance. */
export function kmOn(s: StrollState, k: string): number {
  const other = sessionsOn(s, k)
    .filter((x) => !SPORTS[x.sport].steps)
    .reduce((a, x) => a + x.meters, 0);
  return stepKm(s, stepsOn(s, k)) + other / 1000;
}

export function lastDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * DAY));
}
export function weekKeys(): string[] {
  const dow = (new Date().getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => dayKey(Date.now() + (i - dow) * DAY));
}

export const isActiveDay = (s: StrollState, k: string) => stepsOn(s, k) >= s.goal || secsOn(s, k) >= 30 * 60;

export function streak(s: StrollState): number {
  let n = 0;
  let t = Date.now();
  if (!isActiveDay(s, dayKey(t))) t -= DAY;
  while (isActiveDay(s, dayKey(t))) {
    n++;
    t -= DAY;
  }
  return n;
}
export function bestStreak(s: StrollState): number {
  const keys = new Set([...Object.keys(s.days), ...s.sessions.map((x) => dayKey(x.start))]);
  const hits = [...keys].filter((k) => isActiveDay(s, k)).sort();
  let best = 0;
  let run = 0;
  let prev = 0;
  for (const k of hits) {
    const t = keyToDate(k).getTime();
    run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return best;
}

export const totalSteps = (s: StrollState) => Object.keys(s.days).reduce((a, k) => a + stepsOn(s, k), 0);
export const sportTotal = (s: StrollState, sport: Sport, key: 'meters' | 'laps' | 'secs' = 'meters') =>
  s.sessions.filter((x) => x.sport === sport).reduce((a, x) => a + x[key], 0);

export function xp(s: StrollState): number {
  const cycleXp = Math.floor((sportTotal(s, 'cycle') / 1000) * 25);
  const swimXp = sportTotal(s, 'swim', 'laps') * 2;
  return Math.floor(totalSteps(s) / 10) + cycleXp + swimXp + Object.values(s.claimed).reduce((a, v) => a + v, 0);
}
export function level(s: StrollState) {
  const x = xp(s);
  let L = 1;
  while (250 * (L + 1) * L <= x) L++;
  return { L, x, lo: 250 * L * (L - 1), hi: 250 * (L + 1) * L };
}
const TITLES: [number, string][] = [
  [1, 'Fresh Starter'],
  [3, 'Park Regular'],
  [5, 'Trail Explorer'],
  [8, 'All-Rounder'],
  [12, 'Legend'],
];
export const levelTitle = (L: number) => TITLES.filter((t) => L >= t[0]).pop()![1];

// ---- daily challenge ---------------------------------------------------------
export type Challenge = {
  id: string;
  title: string;
  desc: string;
  sport: Sport | 'any';
  max: number;
  unit: string;
  xp: number;
  /** Interval coaching: rounds of brisk then easy minutes. */
  intervals?: { rounds: number; brisk: number; easy: number };
};
const CHALLENGES: Challenge[] = [
  { id: 'intervals', title: 'Brisk intervals', desc: 'Brisk walk 5 min, slow down 2 min. Repeat 3 times.', sport: 'walk', max: 21, unit: 'min', xp: 80, intervals: { rounds: 3, brisk: 5, easy: 2 } },
  { id: 'run3', title: 'Run 3 km', desc: 'An easy 3 km run at a pace you can talk at.', sport: 'run', max: 3, unit: 'km', xp: 80 },
  { id: 'walk30', title: 'Walk 30 minutes', desc: 'Thirty minutes of walking, in one go or a few.', sport: 'walk', max: 30, unit: 'min', xp: 80 },
  { id: 'ride10', title: 'Ride 10 km', desc: 'Get on the bike for 10 km today.', sport: 'cycle', max: 10, unit: 'km', xp: 80 },
  { id: 'swim20', title: 'Swim 20 laps', desc: 'Twenty pool lengths, any stroke.', sport: 'swim', max: 20, unit: 'laps', xp: 80 },
  { id: 'steps12', title: '12,000 steps', desc: 'Go past your usual goal: 12,000 steps today.', sport: 'any', max: 12000, unit: 'steps', xp: 80 },
  { id: 'mix', title: 'Two sports today', desc: 'Mix it up: do two different sports today.', sport: 'any', max: 2, unit: 'sports', xp: 80 },
];
export function challengeFor(k: string = todayKey()): Challenge {
  const d = keyToDate(k);
  const start = new Date(d.getFullYear(), 0, 0).getTime();
  const doy = Math.floor((d.getTime() - start) / DAY);
  return CHALLENGES[doy % CHALLENGES.length];
}
export type Extra = { sport: Sport; secs: number; meters: number; laps: number; steps: number } | null;
export function challengeProgress(s: StrollState, extra: Extra = null, k: string = todayKey()): number {
  const c = challengeFor(k);
  const list = sessionsOn(s, k).map((x) => ({ sport: x.sport, secs: x.secs, meters: x.meters, laps: x.laps, steps: x.steps }));
  if (extra) list.push(extra);
  const of = (sp: Sport) => list.filter((x) => x.sport === sp);
  switch (c.id) {
    case 'intervals':
    case 'walk30':
      return of('walk').reduce((a, x) => a + x.secs, 0) / 60;
    case 'run3':
      return of('run').reduce((a, x) => a + x.meters, 0) / 1000;
    case 'ride10':
      return of('cycle').reduce((a, x) => a + x.meters, 0) / 1000;
    case 'swim20':
      return of('swim').reduce((a, x) => a + x.laps, 0);
    case 'steps12':
      return stepsOn(s, k) + (extra?.steps ?? 0);
    case 'mix':
      return new Set(list.map((x) => x.sport)).size;
    default:
      return 0;
  }
}

// ---- quests --------------------------------------------------------------------
export type Quest = { id: string; name: string; v: number; max: number; xp: number; unit?: string; kind: 'steps' | 'bolt' | 'flag' | 'mountain' };
export function quests(s: StrollState, extra: Extra = null) {
  const t = todayKey();
  const steps = stepsOn(s, t) + (extra?.steps ?? 0);
  const c = challengeFor(t);
  const weekMin = (weekKeys().reduce((a, k) => a + secsOn(s, k), 0) + (extra?.secs ?? 0)) / 60;
  const daily: Quest[] = [
    { id: 'd5k', name: 'Warm-up: 5,000 steps', v: steps, max: 5000, xp: 50, kind: 'steps' },
    { id: 'chal', name: `Challenge: ${c.title}`, v: challengeProgress(s, extra, t), max: c.max, xp: c.xp, unit: c.unit, kind: 'bolt' },
    { id: 'dgoal', name: `Goal: ${fmt(s.goal)} steps`, v: steps, max: s.goal, xp: 50, kind: 'flag' },
  ];
  const weekly: Quest = { id: 'w150', name: 'Active 150 minutes this week', v: weekMin, max: 150, xp: 200, unit: 'min', kind: 'mountain' };
  return { daily, weekly };
}

// ---- badges ---------------------------------------------------------------------
export type Badge = { id: string; name: string; desc: string; color: string; ink: string; label?: string; icon?: 'steps' | 'flame' | 'run' | 'bike' | 'swim' | 'star'; test: (s: StrollState) => boolean };
export const BADGES: Badge[] = [
  { id: 'first', name: 'First Steps', desc: 'Your first workout', color: '#C8F169', ink: '#17172B', icon: 'steps', test: (s) => totalSteps(s) > 0 || s.sessions.length > 0 },
  { id: '10k', name: '10K Club', desc: '10,000 steps in a day', color: '#7B6CF6', ink: '#fff', label: '10K', test: (s) => Object.keys(s.days).some((k) => stepsOn(s, k) >= 10000) },
  { id: 's3', name: 'Hat Trick', desc: '3 active days in a row', color: '#FFB27A', ink: '#17172B', icon: 'flame', test: (s) => bestStreak(s) >= 3 },
  { id: 's7', name: 'Full Week', desc: '7 active days in a row', color: '#F5A524', ink: '#17172B', label: '7', test: (s) => bestStreak(s) >= 7 },
  { id: 'runner', name: 'Runner', desc: 'Run 5 km in one go', color: '#5B4BD6', ink: '#fff', icon: 'run', test: (s) => s.sessions.some((x) => x.sport === 'run' && x.meters >= 5000) },
  { id: 'rider', name: 'Road Rider', desc: 'Cycle 50 km in total', color: '#F08A3E', ink: '#fff', icon: 'bike', test: (s) => sportTotal(s, 'cycle') >= 50000 },
  { id: 'splash', name: 'Splash', desc: 'Swim 20 laps in one go', color: '#3AA7E0', ink: '#fff', icon: 'swim', test: (s) => s.sessions.some((x) => x.sport === 'swim' && x.laps >= 20) },
  {
    id: 'allround',
    name: 'All-Rounder',
    desc: 'All 4 sports in one week',
    color: '#17172B',
    ink: '#C8F169',
    icon: 'star',
    test: (s) => {
      const byWeek = new Map<string, Set<Sport>>();
      for (const x of s.sessions) {
        const d = new Date(x.start);
        const monday = dayKey(d.getTime() - ((d.getDay() + 6) % 7) * DAY);
        if (!byWeek.has(monday)) byWeek.set(monday, new Set());
        byWeek.get(monday)!.add(x.sport);
      }
      return [...byWeek.values()].some((set) => set.size === 4);
    },
  },
];

// ---- finishing a workout -------------------------------------------------------------
function snapshot(s: StrollState) {
  const q = quests(s);
  return {
    q: [...q.daily, q.weekly].filter((x) => x.v >= x.max).map((x) => x.id),
    b: BADGES.filter((b) => b.test(s)).map((b) => b.id),
    st: streak(s),
    L: level(s).L,
    x: xp(s),
  };
}
const claimKey = (id: string, k: string) => `${id === 'w150' ? 'week' + weekKeys()[0] : k}:${id}`;

export type WorkoutResult = {
  session: Session;
  xp: number;
  newQuests: Quest[];
  newBadges: Badge[];
  streakUp: number;
  levelUp: number;
  goalHit: boolean;
  challengeDone: boolean;
};

export function applySession(prev: StrollState, session: Session): { next: StrollState; result: WorkoutResult } {
  const before = snapshot(prev);
  const k = dayKey(session.start);
  const next: StrollState = JSON.parse(JSON.stringify(prev));
  const day = next.days[k] ?? (next.days[k] = { walkSteps: 0, secs: 0 });
  day.walkSteps += session.steps;
  day.secs += Math.round(session.secs);
  next.sessions = [session, ...next.sessions].slice(0, 500);

  const mid = snapshot(next);
  const all = quests(next);
  const byId = Object.fromEntries([...all.daily, all.weekly].map((q) => [q.id, q]));
  const newQuests: Quest[] = [];
  for (const id of mid.q.filter((i) => !before.q.includes(i))) {
    const ck = claimKey(id, k);
    if (!next.claimed[ck]) {
      next.claimed[ck] = byId[id].xp;
      newQuests.push(byId[id]);
    }
  }
  const after = snapshot(next);
  return {
    next,
    result: {
      session,
      xp: after.x - before.x,
      newQuests,
      newBadges: BADGES.filter((b) => after.b.includes(b.id) && !before.b.includes(b.id)),
      streakUp: after.st > before.st ? after.st : 0,
      levelUp: after.L > before.L ? after.L : 0,
      goalHit: newQuests.some((q) => q.id === 'dgoal'),
      challengeDone: newQuests.some((q) => q.id === 'chal'),
    },
  };
}

/** Pays quests completed by steps the phone counted outside a workout. */
export function settleQuests(prev: StrollState): StrollState {
  const all = quests(prev);
  const k = todayKey();
  let changed = false;
  const next: StrollState = { ...prev, claimed: { ...prev.claimed } };
  for (const q of [...all.daily, all.weekly]) {
    const ck = claimKey(q.id, k);
    if (q.v >= q.max && !next.claimed[ck]) {
      next.claimed[ck] = q.xp;
      changed = true;
    }
  }
  return changed ? next : prev;
}

// ---- formatting & charts ----------------------------------------------------------------
export const mmss = (secs: number) => {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};
/** Running/walking pace in min:sec per km, or "–". */
export const pace = (secs: number, meters: number) => (meters < 50 ? '–' : mmss((secs / meters) * 1000));
export const swimPace = (secs: number, meters: number) => (meters < 25 ? '–' : mmss((secs / meters) * 100));
export const speedKmh = (secs: number, meters: number) => (secs < 5 ? 0 : meters / 1000 / (secs / 3600));

/** Distance in metres (laps × pool for swims) per calendar month for the last n months, oldest first. */
export function monthlyTotals(s: StrollState, sport: Sport | 'all', n = 8) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    const list = s.sessions.filter((x) => {
      const sd = new Date(x.start);
      return sd.getFullYear() === d.getFullYear() && sd.getMonth() === d.getMonth() && (sport === 'all' || x.sport === sport);
    });
    return {
      label: d.toLocaleDateString('en-US', { month: 'short' }),
      meters: list.reduce((a, x) => a + x.meters, 0),
      kcal: list.reduce((a, x) => a + x.kcal, 0),
      secs: list.reduce((a, x) => a + x.secs, 0),
      count: list.length,
    };
  });
}

/** Active minutes per bucket for the Activity chart: 7 days, 5 weeks or 12 months. */
export function activeBuckets(s: StrollState, period: 'week' | 'month' | 'year') {
  if (period === 'week')
    return lastDays(7).map((k) => ({ label: keyToDate(k).toLocaleDateString('en-US', { weekday: 'short' }), mins: secsOn(s, k) / 60, today: k === todayKey() }));
  if (period === 'month')
    return Array.from({ length: 5 }, (_, i) => {
      const keys = Array.from({ length: 7 }, (_, j) => dayKey(Date.now() - ((4 - i) * 7 + (6 - j)) * DAY));
      return { label: i === 4 ? 'This wk' : `-${4 - i} wk`, mins: keys.reduce((a, k) => a + secsOn(s, k), 0) / 60, today: i === 4 };
    });
  return monthlyTotals(s, 'all', 12).map((m, i) => ({ label: m.label.slice(0, 1), mins: m.secs / 60, today: i === 11 }));
}

// ---- workout labels -------------------------------------------------------------
export function sessionTitle(x: Session) {
  const h = new Date(x.start).getHours();
  const part = h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening';
  return `${part} ${SPORTS[x.sport].noun}`;
}
export function sessionLine(x: Session) {
  const d = new Date(x.start);
  const day = d.toDateString() === new Date().toDateString() ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dist = x.sport === 'swim' ? `${x.laps} laps` : `${(x.meters / 1000).toFixed(2)} km`;
  return `${day} · ${time} · ${dist} · ${mmss(x.secs)}`;
}
