/**
 * Android history from Health Connect: daily step totals and heart rate.
 * Health Connect holds what the phone (Android 14+ on supported devices), Google Fit,
 * Samsung Health, a watch and similar apps record, so activity outside Stroll still counts.
 */
import {
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import type { HealthStatus, HrSample } from './health';

const PERMS = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'HeartRate' },
] as const;

let initialized = false;
async function ensureInit(): Promise<boolean> {
  if (!initialized) initialized = await initialize();
  return initialized;
}

async function granted(recordType: 'Steps' | 'HeartRate'): Promise<boolean> {
  const list = await getGrantedPermissions();
  return list.some((p) => p.recordType === recordType && p.accessType === 'read');
}

export async function healthStatus(): Promise<HealthStatus> {
  try {
    const sdk = await getSdkStatus();
    if (sdk === SdkAvailabilityStatus.SDK_UNAVAILABLE) return 'unavailable';
    if (sdk === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs-update';
    if (!(await ensureInit())) return 'unavailable';
    return (await granted('Steps')) ? 'granted' : 'not-granted';
  } catch {
    return 'unavailable';
  }
}

/** Shows Health Connect's permission screen for reading steps and heart rate. */
export async function requestHealthSteps(): Promise<boolean> {
  try {
    if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE || !(await ensureInit())) return false;
    const got = await requestPermission([...PERMS]);
    return got.some((p) => p.recordType === 'Steps' && p.accessType === 'read');
  } catch {
    return false;
  }
}

/** Total steps per day (local midnight to midnight, or now for today). Days that fail are left out. */
export async function readHealthSteps(dayKeys: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  if ((await healthStatus()) !== 'granted') return out;
  for (const k of dayKeys) {
    const start = new Date(`${k}T00:00:00`);
    const end = new Date(Math.min(start.getTime() + 86_400_000, Date.now()));
    try {
      const r = await aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      out[k] = r.COUNT_TOTAL ?? 0;
    } catch {}
  }
  return out;
}

/** Heart-rate samples between two times, oldest first (empty without a watch or permission). */
export async function readHeartRate(from: number, to: number = Date.now()): Promise<HrSample[]> {
  try {
    if (!(await ensureInit()) || !(await granted('HeartRate'))) return [];
    const r = await readRecords('HeartRate', {
      timeRangeFilter: { operator: 'between', startTime: new Date(from).toISOString(), endTime: new Date(to).toISOString() },
      ascendingOrder: true,
      pageSize: 500,
    });
    return r.records.flatMap((rec) => rec.samples.map((x) => ({ t: new Date(x.time).getTime(), bpm: x.beatsPerMinute })));
  } catch {
    return [];
  }
}

export const openHealthSettings = () => openHealthConnectSettings();
