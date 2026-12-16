/**
 * Route recording. Uses a background location task (an Android foreground service with a
 * notification, iOS background location mode) so the route keeps recording with the screen off.
 * Falls back to foreground-only updates if the background task can't start.
 * Import this module at app start: the task must be defined at the top level.
 */
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

export const ROUTE_TASK = 'stroll-route';

export type Fix = { lat: number; lon: number; t: number; acc: number; alt: number | null; speed: number | null };
type Listener = (fixes: Fix[]) => void;
const listeners = new Set<Listener>();

const toFix = (l: Location.LocationObject): Fix => ({
  lat: l.coords.latitude,
  lon: l.coords.longitude,
  t: l.timestamp,
  acc: l.coords.accuracy ?? 99,
  alt: l.coords.altitude ?? null,
  speed: l.coords.speed ?? null,
});
const emit = (fixes: Fix[]) => listeners.forEach((fn) => fn(fixes));

if (Platform.OS !== 'web') {
  TaskManager.defineTask(ROUTE_TASK, async ({ data, error }) => {
    if (error || !data) return;
    const { locations } = data as { locations: Location.LocationObject[] };
    if (locations?.length) emit(locations.map(toFix));
  });
}

export function onFixes(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

let foregroundSub: Location.LocationSubscription | null = null;

export type GpsState = 'on' | 'denied' | 'off';

/** Starts recording. Returns 'denied' when location access was refused. */
export async function startRoute(title: string): Promise<GpsState> {
  if (Platform.OS === 'web') return 'off';
  try {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (!fg.granted) return 'denied';
    try {
      await Location.startLocationUpdatesAsync(ROUTE_TASK, {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 2000,
        distanceInterval: 4,
        activityType: Location.ActivityType.Fitness,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: title,
          notificationBody: 'Recording your route. Open Stroll to see your stats.',
          notificationColor: '#7B6CF6',
          killServiceOnDestroy: true,
        },
      });
    } catch {
      foregroundSub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 4 },
        (l) => emit([toFix(l)]),
      );
    }
    return 'on';
  } catch {
    return 'off';
  }
}

export async function stopRoute() {
  foregroundSub?.remove();
  foregroundSub = null;
  try {
    if (await TaskManager.isTaskRegisteredAsync(ROUTE_TASK)) await Location.stopLocationUpdatesAsync(ROUTE_TASK);
  } catch {}
}

/** Great-circle distance in metres. */
export function haversine(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6_371_000;
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat);
  const dLon = toR(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Keeps at most n points, evenly spaced, always including the last one. */
export function downsample<T>(pts: T[], n = 400): T[] {
  if (pts.length <= n) return pts;
  const step = pts.length / n;
  const out: T[] = [];
  for (let i = 0; i < n - 1; i++) out.push(pts[Math.floor(i * step)]);
  out.push(pts[pts.length - 1]);
  return out;
}
