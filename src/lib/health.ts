/**
 * Health Connect is Android-only; health.android.ts is used there.
 * On iOS and web these do nothing (iOS step history comes from the Pedometer instead).
 */
export type HealthStatus = 'granted' | 'not-granted' | 'needs-update' | 'unavailable';
export type HrSample = { t: number; bpm: number };

export async function healthStatus(): Promise<HealthStatus> {
  return 'unavailable';
}
export async function requestHealthSteps(): Promise<boolean> {
  return false;
}
export async function readHealthSteps(_dayKeys: string[]): Promise<Record<string, number>> {
  return {};
}
export async function readHeartRate(_from: number, _to?: number): Promise<HrSample[]> {
  return [];
}
export function openHealthSettings(): void {}
