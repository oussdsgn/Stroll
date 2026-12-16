import type { LatLon } from '@/lib/social';

export type MapPerson = { id: string; initial: string; color: string; textColor?: string; pos: LatLon; trail: LatLon[]; label?: string };
export type MapArea = { id: string; pos: LatLon; total: number; label: string; sub: string };

const LONDON: LatLon = [51.5072, -0.1276];

/** The bounds around a set of points (west, south, east, north), or a centre when there are fewer than two. */
export function bboxOf(pts: LatLon[]): { bounds: [number, number, number, number] | null; center: [number, number] } {
  if (pts.length < 2) {
    const c = pts[0] ?? LONDON;
    return { bounds: null, center: [c[1], c[0]] };
  }
  const lats = pts.map((p) => p[0]);
  const lons = pts.map((p) => p[1]);
  let [w, s, e, n] = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
  // Keep at least ~300 m across, so two people side by side don't zoom the map in to street-sign level.
  const minSpan = 0.003;
  if (e - w < minSpan) [w, e] = [(w + e) / 2 - minSpan / 2, (w + e) / 2 + minSpan / 2];
  if (n - s < minSpan) [s, n] = [(s + n) / 2 - minSpan / 2, (s + n) / 2 + minSpan / 2];
  return { bounds: [w, s, e, n], center: [(w + e) / 2, (s + n) / 2] };
}
