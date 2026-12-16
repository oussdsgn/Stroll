import { SPORTS } from './game';
import type { LatLon, LiveSport } from './social';

/** "5:12 /km" for a run, "21 km/h" for a ride, "walking" for a walk. */
export function liveLabel(sport: LiveSport, meters: number, secs: number): string {
  if (sport === 'run' && meters > 50) {
    const s = secs / (meters / 1000);
    return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')} /km`;
  }
  if (sport === 'cycle' && secs > 0) return `${Math.round((meters / secs) * 3.6)} km/h`;
  return SPORTS[sport].verb.toLowerCase();
}

export const km = (m: number) => `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`;

export function minutesSince(iso: string, now: number): number {
  return Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
}

/** Six colours people can pick for their dot. */
export const PERSON_COLORS = ['#7B6CF6', '#E0457A', '#3AA7E0', '#F08A3E', '#6FA316', '#5B4BD6'];

export function countsLine(a: { walking: number; running: number; cycling: number }) {
  return [a.walking && `${a.walking} walking`, a.running && `${a.running} running`, a.cycling && `${a.cycling} cycling`].filter(Boolean).join(' · ');
}

export function distanceKm(a: LatLon, b: LatLon) {
  const toR = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(toR(b[0] - a[0]) / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(toR(b[1] - a[1]) / 2) ** 2;
  const m = 2 * 6371000 * Math.asin(Math.sqrt(h));
  return m < 1000 ? `${Math.round(m / 50) * 50} m` : `${(m / 1000).toFixed(1)} km`;
}

