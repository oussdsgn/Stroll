import { supabase } from './supabase';
import * as demo from './social-demo';

/**
 * Live together: typed calls to the database functions in supabase/migrations. Every privacy rule is
 * enforced there; this file only moves data. With EXPO_PUBLIC_SOCIAL_DEMO=1 it returns sample data
 * instead, to preview the screens without a project.
 */
export const DEMO = process.env.EXPO_PUBLIC_SOCIAL_DEMO === '1';
export const socialAvailable = DEMO || supabase !== null;

export type LiveSport = 'walk' | 'run' | 'cycle';
export type LatLon = [number, number];

export type Profile = {
  id: string;
  first_name: string;
  color: string;
  adult: boolean;
  invisible: boolean;
  share_friends: boolean;
  count_in_areas: boolean;
  show_on_boards: boolean;
  hide_m: 200 | 500;
};
export type Friend = { user_id: string; first_name: string; color: string; live: boolean; sport: LiveSport | null; since: string };
export type LivePerson = { user_id: string; first_name: string; color: string; sport: LiveSport; started_at: string; meters: number; secs: number; lat: number; lon: number; trail: LatLon[] };
export type Area = { cell: string; lat: number; lon: number; walking: number; running: number; cycling: number; total: number };
export type AreaDetail = {
  cell: string;
  lat: number;
  lon: number;
  now: { walking: number; running: number; cycling: number; total: number } | null;
  hours: { hour: number; avg: number }[];
  board: { rank: number; first_name: string; color: string; meters: number; me: boolean }[];
  me: { rank: number; meters: number } | null;
};
export type GroupSummary = { id: string; name: string; sport: LiveSport; starts_at: string; goal_m: number | null; status: 'invited' | 'joined'; owner: string; mine: boolean; joined: number };
export type GroupMember = { user_id: string; first_name: string; color: string; status: string; me: boolean; meters: number; live: boolean; lat: number | null; lon: number | null; trail: LatLon[] };
export type GroupDetail = { id: string; name: string; sport: LiveSport; starts_at: string; goal_m: number | null; ended: boolean; mine: boolean; total_m: number; members: GroupMember[] };
export type Cheer = { first_name: string; color: string; at: string };
export type InviteResult = { kind: 'friend'; name: string; user_id: string } | { kind: 'group'; name: string; group_id: string; by: string };

/** A failed call, with a message that can be shown to the person. */
export class SocialError extends Error {}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (DEMO) return demo.rpc(fn, args) as T;
  if (!supabase) throw new SocialError('Live together isn’t set up in this build.');
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    const msg = /fetch|network/i.test(error.message) ? 'No connection. Try again when you’re online.' : error.message;
    throw new SocialError(msg);
  }
  return data as T;
}

// ---- account

export async function currentUserId(): Promise<string | null> {
  if (DEMO) return demo.ME;
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export function onAuthChange(cb: (userId: string | null) => void): () => void {
  if (!supabase || DEMO) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session?.user.id ?? null));
  return () => data.subscription.unsubscribe();
}

/** Where the emailed sign-in link sends people back to: the app's auth-callback screen. */
export const AUTH_REDIRECT = 'stroll://auth-callback';

/** Emails a sign-in link (and a code, if the project's email template shows one). */
export async function sendCode(email: string): Promise<void> {
  if (DEMO) return;
  if (!supabase) throw new SocialError('Live together isn’t set up in this build.');
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: AUTH_REDIRECT } });
  if (error) throw new SocialError(/rate limit/i.test(error.message) ? 'Too many sign-in emails were sent in the last hour. Try again later.' : error.message);
}

/** Finishes sign-in from the emailed link (the `code` it brings back to the app). */
export async function completeSignIn(code: string): Promise<void> {
  if (DEMO) return;
  if (!supabase) throw new SocialError('Live together isn’t set up in this build.');
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw new SocialError('This sign-in link has expired or was opened on another phone. Ask for a new one.');
}

export async function verifyCode(email: string, code: string): Promise<void> {
  if (DEMO) return;
  if (!supabase) throw new SocialError('Live together isn’t set up in this build.');
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error) throw new SocialError(error.message.includes('expired') ? 'That code has expired or is wrong. Ask for a new one.' : error.message);
}

export async function signOut(): Promise<void> {
  if (supabase && !DEMO) await supabase.auth.signOut();
}

export const myProfile = () => rpc<Profile | null>('my_profile');
export const setProfile = (firstName: string, color: string, adult: boolean) => rpc<Profile>('set_profile', { p_first_name: firstName, p_color: color, p_adult: adult });
export const setPrivacy = (p: Pick<Profile, 'invisible' | 'share_friends' | 'count_in_areas' | 'show_on_boards' | 'hide_m'>) =>
  rpc<Profile>('set_privacy', { p_invisible: p.invisible, p_share_friends: p.share_friends, p_count_in_areas: p.count_in_areas, p_show_on_boards: p.show_on_boards, p_hide_m: p.hide_m });
export async function deleteAccount() {
  await rpc<void>('delete_me');
  await signOut();
}

// ---- friends

export const createInvite = (groupId?: string) => rpc<string>('create_invite', { p_group: groupId ?? null });
export const acceptInvite = (code: string) => rpc<InviteResult>('accept_invite', { p_code: code });
export const myFriends = () => rpc<Friend[]>('my_friends');
export const removeFriend = (userId: string) => rpc<void>('remove_friend', { p_user: userId });
export const blockUser = (userId: string) => rpc<void>('block_user', { p_user: userId });
export const unblockUser = (userId: string) => rpc<void>('unblock_user', { p_user: userId });
export const myBlocks = () => rpc<{ user_id: string; first_name: string }[]>('my_blocks');

// ---- live

export const startLive = (sport: LiveSport, [lat, lon]: LatLon, groupId?: string | null) => rpc<string>('start_live', { p_sport: sport, p_lat: lat, p_lon: lon, p_group: groupId ?? null });
export const reportLive = (session: string, [lat, lon]: LatLon, meters: number, secs: number) =>
  rpc<void>('report_live', { p_session: session, p_lat: lat, p_lon: lon, p_meters: meters, p_secs: Math.round(secs) });
export const endLive = (session: string) => rpc<void>('end_live', { p_session: session });

const trailOf = (t: unknown): LatLon[] => (Array.isArray(t) ? (t as LatLon[]) : []);
export const friendsLive = async () => (await rpc<LivePerson[]>('friends_live')).map((p) => ({ ...p, trail: trailOf(p.trail) }));
export const areasNearby = ([lat, lon]: LatLon, km = 3) => rpc<Area[]>('areas_nearby', { p_lat: lat, p_lon: lon, p_km: km });
export const areaDetail = (cell: string) => rpc<AreaDetail>('area_detail', { p_cell: cell });

// ---- groups and cheers

export const createGroup = (name: string, sport: LiveSport, startsAt: Date, goalM: number | null, invitees: string[]) =>
  rpc<string>('create_group', { p_name: name, p_sport: sport, p_starts_at: startsAt.toISOString(), p_goal_m: goalM, p_invitees: invitees });
export const joinGroup = (id: string) => rpc<void>('join_group', { p_group: id });
export const leaveGroup = (id: string) => rpc<void>('leave_group', { p_group: id });
export const endGroup = (id: string) => rpc<void>('end_group', { p_group: id });
export const myGroups = () => rpc<GroupSummary[]>('my_groups');
export const groupDetail = async (id: string) => {
  const g = await rpc<GroupDetail>('group_detail', { p_group: id });
  return { ...g, members: g.members.map((m) => ({ ...m, trail: trailOf(m.trail) })) };
};
export const sendCheer = (userId: string) => rpc<boolean>('send_cheer', { p_to: userId });
export const myCheers = (since: Date) => rpc<Cheer[]>('my_cheers', { p_since: since.toISOString() });

/** The invite link someone opens in Stroll. */
export const inviteLink = (code: string) => `stroll://invite/${code}`;
