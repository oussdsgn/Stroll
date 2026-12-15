/**
 * Android step history from Health Connect.
 * Health Connect holds the steps that the phone (Android 14+ on supported devices), Google Fit,
 * Samsung Health, a watch and similar apps record, so walking without Stroll open still counts.
 */
import {
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

import type { HealthStatus } from './health';

const STEPS = { accessType: 'read', recordType: 'Steps' } as const;

let initialized = false;
async function ensureInit(): Promise<boolean> {
  if (!initialized) initialized = await initialize();
  return initialized;
}

export async function healthStatus(): Promise<HealthStatus> {
  try {
    const sdk = await getSdkStatus();
    if (sdk === SdkAvailabilityStatus.SDK_UNAVAILABLE) return 'unavailable';
    if (sdk === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'needs-update';
    if (!(await ensureInit())) return 'unavailable';
    const granted = await getGrantedPermissions();
    return granted.some((p) => p.recordType === 'Steps' && p.accessType === 'read') ? 'granted' : 'not-granted';
  } catch {
    return 'unavailable';
  }
}

/** Shows Health Connect's own permission screen for reading steps. */
export async function requestHealthSteps(): Promise<boolean> {
  try {
    if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE || !(await ensureInit())) return false;
    const granted = await requestPermission([STEPS]);
    return granted.some((p) => p.recordType === 'Steps' && p.accessType === 'read');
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

export const openHealthSettings = () => openHealthConnectSettings();
