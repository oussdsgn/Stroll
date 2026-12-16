/**
 * Sample data for previewing Live together without a Supabase project (EXPO_PUBLIC_SOCIAL_DEMO=1).
 * Made-up people walking around Hyde Park, London. Never used when a project is configured.
 */
export const ME = 'demo-me';
export const DEMO_HOME: [number, number] = [51.5046, -0.1745];

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const line = (from: [number, number], to: [number, number], n = 12): [number, number][] =>
  Array.from({ length: n }, (_, i) => [from[0] + ((to[0] - from[0]) * i) / (n - 1), from[1] + ((to[1] - from[1]) * i) / (n - 1)]);

const people = [
  { user_id: 'sam', first_name: 'Sam', color: '#7B6CF6', sport: 'run', started_at: ago(18), meters: 3420, secs: 1084, trail: line([51.5026, -0.1790], [51.5037, -0.1620]) },
  { user_id: 'lina', first_name: 'Lina', color: '#6FA316', sport: 'walk', started_at: ago(32), meters: 2600, secs: 1920, trail: line([51.5035, -0.1858], [51.5092, -0.1815]) },
  { user_id: 'omar', first_name: 'Omar', color: '#F08A3E', sport: 'cycle', started_at: ago(41), meters: 14200, secs: 2460, trail: line([51.5108, -0.1760], [51.5116, -0.1600]) },
].map((p) => ({ ...p, lat: p.trail[p.trail.length - 1][0], lon: p.trail[p.trail.length - 1][1] }));

let profile = { id: ME, first_name: 'Sami', color: '#C8F169', adult: true, invisible: false, share_friends: true, count_in_areas: true, show_on_boards: false, hide_m: 200 };
let joinedGroup = false;

export function rpc(fn: string, args?: Record<string, unknown>): unknown {
  switch (fn) {
    case 'my_profile':
      return profile;
    case 'set_profile':
      profile = { ...profile, first_name: String(args?.p_first_name), color: String(args?.p_color), adult: Boolean(args?.p_adult) };
      return profile;
    case 'set_privacy':
      profile = { ...profile, invisible: !!args?.p_invisible, share_friends: !!args?.p_share_friends, count_in_areas: !!args?.p_count_in_areas, show_on_boards: !!args?.p_show_on_boards, hide_m: Number(args?.p_hide_m) };
      return profile;
    case 'friends_live':
      return people;
    case 'my_friends':
      return [
        ...people.map((p) => ({ user_id: p.user_id, first_name: p.first_name, color: p.color, live: true, sport: p.sport, since: ago(60 * 24 * 30) })),
        { user_id: 'maya', first_name: 'Maya', color: '#E0457A', live: false, sport: null, since: ago(60 * 24 * 9) },
      ];
    case 'areas_nearby':
      return [
        { cell: 'gcpvh2', lat: 51.5078, lon: -0.1640, walking: 8, running: 3, cycling: 2, total: 13 },
        { cell: 'gcpvh0', lat: 51.5060, lon: -0.1800, walking: 5, running: 0, cycling: 0, total: 5 },
      ];
    case 'area_detail':
      return {
        cell: args?.p_cell, lat: 51.5078, lon: -0.1640,
        now: { walking: 8, running: 3, cycling: 2, total: 13 },
        hours: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((hour, i) => ({ hour, avg: [2, 4, 6, 5, 4, 5, 7, 6, 7, 8, 10, 12, 11, 8, 5, 3][i] })),
        board: [
          { rank: 1, first_name: 'Maya', color: '#E0457A', meters: 84200, me: false },
          { rank: 2, first_name: 'Jo', color: '#3AA7E0', meters: 71000, me: false },
        ],
        me: { rank: 12, meters: 18200 },
      };
    case 'my_groups':
      return [{ id: 'g1', name: 'Sunday Serpentine loop', sport: 'walk', starts_at: ago(-60 * 20), goal_m: 20000, status: joinedGroup ? 'joined' : 'invited', owner: 'Lina', mine: false, joined: 3 }];
    case 'group_detail':
      return {
        id: 'g1', name: 'Sunday Serpentine loop', sport: 'walk', starts_at: ago(34), goal_m: 20000, ended: false, mine: false, total_m: 12400,
        members: [
          { user_id: ME, first_name: profile.first_name, color: profile.color, status: 'joined', me: true, meters: 3400, live: true, lat: 51.5052, lon: -0.1690, trail: line([51.5050, -0.1745], [51.5052, -0.1690], 8) },
          { user_id: 'lina', first_name: 'Lina', color: '#6FA316', status: 'joined', me: false, meters: 3200, live: true, lat: 51.5049, lon: -0.1715, trail: line([51.5046, -0.1760], [51.5049, -0.1715], 8) },
          { user_id: 'sam', first_name: 'Sam', color: '#7B6CF6', status: 'joined', me: false, meters: 3500, live: true, lat: 51.5053, lon: -0.1650, trail: line([51.5050, -0.1720], [51.5053, -0.1650], 8) },
          { user_id: 'maya', first_name: 'Maya', color: '#E0457A', status: 'joined', me: false, meters: 2300, live: true, lat: 51.5035, lon: -0.1700, trail: line([51.5036, -0.1660], [51.5035, -0.1700], 8) },
        ],
      };
    case 'join_group':
      joinedGroup = true;
      return null;
    case 'create_invite':
      return 'K7P2QX9M';
    case 'accept_invite':
      return { kind: 'friend', name: 'Sam', user_id: 'sam' };
    case 'my_blocks':
      return [];
    case 'send_cheer':
      return true;
    case 'my_cheers':
      return [];
    case 'create_group':
      return 'g1';
    default:
      return null;
  }
}
