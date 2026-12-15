/**
 * Stroll game rules: pure functions over the saved state.
 * XP: 1 per 10 steps, plus quest rewards. Levels need 500, 1500, 3000, 5000… XP (250·L·(L-1)).
 */

export type DayLog = {
  /** Steps counted during walks started in the app. */
  walkSteps: number;
  /** Steps the phone counted for the whole day (iOS history), when available. */
  deviceSteps?: number;
  /** Active walking time in seconds (walks in the app). */
  secs: number;
};

export type StrollState = {
  v: 1;
  name: string;
  onboarded: boolean;
  goal: number;
  stride: number; // metres
  weight: number; // kg
  days: Record<string, DayLog>;
  /** Quest rewards already paid, keyed "<day or week>:<quest id>", value = XP paid. */
  claimed: Record<string, number>;
  bestWalk: number;
};

export const blankState = (): StrollState => ({
  v: 1,
  name: '',
  onboarded: false,
  goal: 10000,
  stride: 0.75,
  weight: 70,
  days: {},
  claimed: {},
  bestWalk: 0,
});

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
  if (!d) return 0;
  return Math.max(d.walkSteps || 0, d.deviceSteps || 0);
}
export const secsOn = (s: StrollState, k: string) => s.days[k]?.secs || 0;
export const km = (s: StrollState, steps: number) => (steps * s.stride) / 1000;
/** About 0.5 kcal per kg of body weight per 1,000 walking steps. */
export const kcal = (s: StrollState, steps: number) => steps * 0.0005 * s.weight;

export function lastDays(n: number): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(Date.now() - (n - 1 - i) * DAY));
}
/** Monday → Sunday of the current week. */
export function weekKeys(): string[] {
  const dow = (new Date().getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => dayKey(Date.now() + (i - dow) * DAY));
}

export const totalSteps = (s: StrollState) => Object.keys(s.days).reduce((a, k) => a + stepsOn(s, k), 0);

export function streak(s: StrollState): number {
  let n = 0;
  let t = Date.now();
  if (stepsOn(s, dayKey(t)) < s.goal) t -= DAY; // today still in progress
  while (stepsOn(s, dayKey(t)) >= s.goal) {
    n++;
    t -= DAY;
  }
  return n;
}

export function bestStreak(s: StrollState): number {
  const hits = Object.keys(s.days)
    .filter((k) => stepsOn(s, k) >= s.goal)
    .sort();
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

export const xp = (s: StrollState) =>
  Math.floor(totalSteps(s) / 10) + Object.values(s.claimed).reduce((a, v) => a + v, 0);

export function level(s: StrollState) {
  const x = xp(s);
  let L = 1;
  while (250 * (L + 1) * L <= x) L++;
  return { L, x, lo: 250 * L * (L - 1), hi: 250 * (L + 1) * L };
}

const TITLES: [number, string][] = [
  [1, 'Newbie Stroller'],
  [3, 'Park Walker'],
  [5, 'Trail Explorer'],
  [8, 'Hill Climber'],
  [12, 'Path Legend'],
];
export const levelTitle = (L: number) => TITLES.filter((t) => L >= t[0]).pop()![1];

export type Quest = {
  id: string;
  name: string;
  v: number;
  max: number;
  xp: number;
  unit?: string;
  kind: 'steps' | 'clock' | 'flag' | 'mountain';
};

export function quests(s: StrollState, extraSteps = 0, extraSecs = 0) {
  const t = todayKey();
  const steps = stepsOn(s, t) + extraSteps;
  const min = (secsOn(s, t) + extraSecs) / 60;
  const wkKm = weekKeys().reduce((a, k) => a + km(s, stepsOn(s, k)), 0) + km(s, extraSteps);
  const daily: Quest[] = [
    { id: 'd5k', name: 'Warm-up: 5,000 steps', v: steps, max: 5000, xp: 50, kind: 'steps' },
    { id: 'd30', name: 'Walk 30 minutes', v: min, max: 30, xp: 50, unit: 'min', kind: 'clock' },
    { id: 'dgoal', name: `Daily goal: ${fmt(s.goal)} steps`, v: steps, max: s.goal, xp: 50, kind: 'flag' },
  ];
  const weekly: Quest = { id: 'w40', name: 'Trailblazer: walk 40 km this week', v: wkKm, max: 40, xp: 200, unit: 'km', kind: 'mountain' };
  return { daily, weekly };
}

export type Badge = { id: string; name: string; color: string; ring: string; label?: string; test: (s: StrollState) => boolean };
export const BADGES: Badge[] = [
  { id: 'first', name: 'First Steps', color: '#2FA84F', ring: '#D9F2C4', test: (s) => totalSteps(s) > 0 },
  { id: '10k', name: '10K Club', color: '#2F8CF0', ring: '#DCEBFF', label: '10K', test: (s) => Object.keys(s.days).some((k) => stepsOn(s, k) >= 10000) },
  { id: 's3', name: 'Hat Trick', color: '#FF7A45', ring: '#FFE6DA', test: (s) => bestStreak(s) >= 3 },
  { id: 's7', name: 'Full Week', color: '#F5A524', ring: '#FFF1CF', label: '7', test: (s) => bestStreak(s) >= 7 },
  { id: '15k', name: 'Overachiever', color: '#F2546B', ring: '#FDE0E5', label: '15K', test: (s) => Object.keys(s.days).some((k) => stepsOn(s, k) >= 15000) },
  { id: 'mara', name: 'Marathoner', color: '#1E7A3A', ring: '#CDEBD5', label: '42', test: (s) => km(s, totalSteps(s)) >= 42.2 },
];

function snapshot(s: StrollState) {
  const q = quests(s);
  return {
    q: [...q.daily, q.weekly].filter((x) => x.v >= x.max).map((x) => x.id),
    b: BADGES.filter((b) => b.test(s)).map((b) => b.id),
    st: streak(s),
    L: level(s).L,
  };
}

export type WalkResult = {
  steps: number;
  secs: number;
  xp: number;
  newQuests: Quest[];
  newBadges: Badge[];
  streakUp: number;
  levelUp: number;
  goalHit: boolean;
};

/** Adds a finished walk to the state and pays out any newly completed quests. */
export function applyWalk(prev: StrollState, steps: number, secs: number): { next: StrollState; result: WalkResult } {
  const before = snapshot(prev);
  const k = todayKey();
  const next: StrollState = JSON.parse(JSON.stringify(prev));
  const day = next.days[k] ?? (next.days[k] = { walkSteps: 0, secs: 0 });
  // On iOS the phone's own count already includes this walk; walkSteps only matters when it is larger.
  day.walkSteps += steps;
  day.secs += Math.round(secs);
  next.bestWalk = Math.max(next.bestWalk, steps);

  const after = snapshot(next);
  const all = quests(next);
  const byId = Object.fromEntries([...all.daily, all.weekly].map((q) => [q.id, q]));
  const newIds = after.q.filter((id) => !before.q.includes(id));
  let bonus = 0;
  const newQuests: Quest[] = [];
  for (const id of newIds) {
    const ck = `${id === 'w40' ? 'week' + weekKeys()[0] : k}:${id}`;
    if (!next.claimed[ck]) {
      next.claimed[ck] = byId[id].xp;
      bonus += byId[id].xp;
      newQuests.push(byId[id]);
    }
  }
  const final = snapshot(next);
  return {
    next,
    result: {
      steps,
      secs,
      xp: Math.floor(steps / 10) + bonus,
      newQuests,
      newBadges: BADGES.filter((b) => final.b.includes(b.id) && !before.b.includes(b.id)),
      streakUp: final.st > before.st ? final.st : 0,
      levelUp: final.L > before.L ? final.L : 0,
      goalHit: newIds.includes('dgoal'),
    },
  };
}

/** Pays quests completed by steps the phone counted outside a walk (iOS history sync). */
export function settleQuests(prev: StrollState): StrollState {
  const all = quests(prev);
  const k = todayKey();
  let changed = false;
  const next: StrollState = { ...prev, claimed: { ...prev.claimed } };
  for (const q of [...all.daily, all.weekly]) {
    const ck = `${q.id === 'w40' ? 'week' + weekKeys()[0] : k}:${q.id}`;
    if (q.v >= q.max && !next.claimed[ck]) {
      next.claimed[ck] = q.xp;
      changed = true;
    }
  }
  return changed ? next : prev;
}
