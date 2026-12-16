import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import * as S from './social';
import { DEMO_HOME } from './social-demo';
import { useStroll } from './store';

type Ctx = {
  /** Live together is configured in this build. */
  available: boolean;
  userId: string | null;
  /** undefined while loading, null when signed in without a profile yet. */
  profile: S.Profile | null | undefined;
  setProfile: (p: S.Profile | null) => void;
  reload: () => Promise<void>;
  /** The group the next workout joins (set by "Start my walk" on a group). */
  setNextGroup: (id: string | null) => void;
  /** The most recent cheer received during the current workout, and when this phone got it. */
  lastCheer: { cheer: S.Cheer; receivedAt: number } | null;
};

const SocialCtx = createContext<Ctx | null>(null);
const REPORT_MS = 5000;
const CHEER_POLL_MS = 15000;

export function SocialProvider({ children }: { children: ReactNode }) {
  const { live } = useStroll();
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<S.Profile | null | undefined>(S.socialAvailable ? undefined : null);
  const [lastCheer, setLastCheer] = useState<{ cheer: S.Cheer; receivedAt: number } | null>(null);
  const nextGroup = useRef<string | null>(null);
  const session = useRef<string | null>(null);
  const starting = useRef(false);
  const lastReport = useRef(0);

  const reload = useCallback(async () => {
    const id = await S.currentUserId();
    setUserId(id);
    if (!id) return setProfile(null);
    setProfile(await S.myProfile().catch(() => null));
  }, []);

  useEffect(() => {
    if (!S.socialAvailable) return;
    const first = setTimeout(reload, 0);
    const off = S.onAuthChange(() => {
      reload();
    });
    return () => {
      clearTimeout(first);
      off();
    };
  }, [reload]);

  // Share the workout: open a live session at the first GPS fix, report every few seconds, end it
  // when the workout ends (which deletes its points on the server). Swims have no GPS.
  const sharing = !!userId && !!profile && !profile.invisible;
  useEffect(() => {
    if (!live) {
      if (session.current) S.endLive(session.current).catch(() => {});
      session.current = null;
      return;
    }
    if (!sharing || live.sport === 'swim' || live.route.length === 0) return;
    if (!session.current) {
      if (starting.current) return;
      starting.current = true;
      S.startLive(live.sport, live.route[0], nextGroup.current)
        .then((id) => {
          session.current = id;
          nextGroup.current = null;
        })
        .catch(() => {})
        .finally(() => {
          starting.current = false;
        });
      return;
    }
    if (Date.now() - lastReport.current < REPORT_MS) return;
    lastReport.current = Date.now();
    S.reportLive(session.current, live.route[live.route.length - 1], live.meters, live.secs).catch(() => {});
  }, [live, sharing]);

  // Cheers arrive during a workout.
  const working = !!live && sharing;
  useEffect(() => {
    if (!working) return;
    let since = new Date();
    const id = setInterval(async () => {
      const got = await S.myCheers(since).catch(() => []);
      if (!got.length) return;
      since = new Date(got[got.length - 1].at);
      setLastCheer({ cheer: got[got.length - 1], receivedAt: Date.now() });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, CHEER_POLL_MS);
    return () => clearInterval(id);
  }, [working]);

  const value = useMemo<Ctx>(
    () => ({
      available: S.socialAvailable,
      userId,
      profile,
      setProfile,
      reload,
      setNextGroup: (id) => {
        nextGroup.current = id;
      },
      lastCheer,
    }),
    [userId, profile, reload, lastCheer],
  );
  return <SocialCtx value={value}>{children}</SocialCtx>;
}

export function useSocial() {
  const v = use(SocialCtx);
  if (!v) throw new Error('useSocial outside SocialProvider');
  return v;
}

/** Where you are now, for "near you" queries (null when location is off). */
export async function whereAmI(): Promise<S.LatLon | null> {
  if (S.DEMO) return DEMO_HOME;
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) {
      const asked = await Location.requestForegroundPermissionsAsync();
      if (!asked.granted) return null;
    }
    const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
    const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return [pos.coords.latitude, pos.coords.longitude];
  } catch {
    return null;
  }
}

/** Calls `fn` now and every `ms` while mounted; returns its latest result. */
export function usePoll<T>(fn: () => Promise<T>, ms: number, deps: unknown[]): { data: T | undefined; error: string | null; refresh: () => void } {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let on = true;
    const run = () =>
      fn()
        .then((d) => {
          if (on) {
            setData(d);
            setError(null);
          }
        })
        .catch((e: Error) => on && setError(e.message));
    run();
    const id = setInterval(run, ms);
    return () => {
      on = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick, ms]);
  return { data, error, refresh: () => setTick((t) => t + 1) };
}
