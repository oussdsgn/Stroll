-- Stroll: Live together.
--
-- Friends see each other live during workouts, groups walk together, and everyone else only sees
-- anonymous activity counts per area. The privacy rules live here, on the server:
--   * Clients never touch tables directly (RLS on, no policies). Everything goes through the
--     SECURITY DEFINER functions below, which apply the rules for the signed-in user.
--   * Locations are shared only during a workout, and the points of a workout are deleted when it ends.
--   * Friends and group members never see positions within `hide_m` (200 or 500 m) of where a
--     workout started; a position that close to the start is not returned at all.
--   * Only adults (who confirmed 18+) share live positions. Invisible users share nothing.
--   * Area counts are anonymous and only shown when at least 3 people are in an area.
--   * Friendships only form through an invite link the other person created: there is no search,
--     so strangers can't find or contact you.

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 20),
  color text not null default '#7B6CF6' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  adult boolean not null default false,
  invisible boolean not null default false,
  share_friends boolean not null default true,
  count_in_areas boolean not null default true,
  show_on_boards boolean not null default false,
  hide_m int not null default 200 check (hide_m in (200, 500)),
  created_at timestamptz not null default now()
);

create table public.friendships (
  a uuid not null references public.profiles (id) on delete cascade,
  b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  sport text not null check (sport in ('walk', 'run', 'cycle')),
  starts_at timestamptz not null default now(),
  goal_m int check (goal_m is null or goal_m between 1000 and 200000),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('invited', 'joined', 'left')),
  primary key (group_id, user_id)
);

create table public.invites (
  code text primary key,
  owner uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  sport text not null check (sport in ('walk', 'run', 'cycle')),
  group_id uuid references public.groups (id) on delete set null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  last_at timestamptz not null default now(),
  start_geog extensions.geography (Point, 4326) not null,
  last_geog extensions.geography (Point, 4326) not null,
  meters real not null default 0,
  secs int not null default 0
);
create index live_sessions_open on public.live_sessions (user_id) where ended_at is null;
create index live_sessions_open_geog on public.live_sessions using gist (last_geog) where ended_at is null;
create index live_sessions_group on public.live_sessions (group_id);

create table public.live_points (
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  t timestamptz not null default now(),
  geog extensions.geography (Point, 4326) not null
);
create index live_points_session on public.live_points (session_id, t);

-- Anonymous area statistics: which ~1 km cells (geohash, 6 characters) were busy when, and how far
-- each person went in a cell this month (for the opt-in leaderboard).
create table public.session_cells (
  session_id uuid not null references public.live_sessions (id) on delete cascade,
  cell text not null,
  hour timestamptz not null,
  primary key (session_id, cell, hour)
);
create table public.area_hours (
  cell text not null,
  hour timestamptz not null,
  users int not null default 0,
  primary key (cell, hour)
);
create table public.area_month (
  cell text not null,
  month date not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  meters real not null default 0,
  primary key (cell, month, user_id)
);

create table public.cheers (
  id bigint generated always as identity primary key,
  from_id uuid not null references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index cheers_to on public.cheers (to_id, created_at);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.blocks enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.invites enable row level security;
alter table public.live_sessions enable row level security;
alter table public.live_points enable row level security;
alter table public.session_cells enable row level security;
alter table public.area_hours enable row level security;
alter table public.area_month enable row level security;
alter table public.cheers enable row level security;

-- ---------------------------------------------------------------- helpers (not callable by clients)

create function public._me() returns uuid
language plpgsql stable security definer set search_path = public, extensions as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Not signed in' using errcode = '28000'; end if;
  return v;
end $$;

create function public._friends(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from friendships where a = least(x, y) and b = greatest(x, y));
$$;

create function public._blocked(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x));
$$;

create function public._pt(lat float8, lon float8) returns extensions.geography
language plpgsql immutable set search_path = public, extensions as $$
begin
  if lat is null or lon is null or lat not between -90 and 90 or lon not between -180 and 180 then
    raise exception 'Bad position' using errcode = '22023';
  end if;
  return st_setsrid(st_makepoint(lon, lat), 4326)::geography;
end $$;

-- The redacted trail of a session: points at least `hide` metres from where it started, oldest first,
-- thinned to at most 300 points, as [[lat, lon], ...].
create function public._trail(p_session uuid, hide int) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  with s as (select start_geog from live_sessions where id = p_session),
  pts as (
    select lp.t, lp.geog, row_number() over (order by lp.t) as rn, count(*) over () as n
    from live_points lp, s
    where lp.session_id = p_session and st_distance(lp.geog, s.start_geog) >= hide
  )
  select coalesce(jsonb_agg(jsonb_build_array(round(st_y(geog::geometry)::numeric, 5), round(st_x(geog::geometry)::numeric, 5)) order by t), '[]'::jsonb)
  from pts where n <= 300 or rn % ceil(n / 300.0)::int = 0 or rn = n;
$$;

-- A live session that other people may see: open, recent, and not near its start.
create function public._shareable(s public.live_sessions, p public.profiles) returns boolean
language sql stable set search_path = public, extensions as $$
  select s.ended_at is null and s.last_at > now() - interval '10 minutes'
     and p.adult and not p.invisible
     and st_distance(s.last_geog, s.start_geog) >= p.hide_m;
$$;

-- Ends sessions nobody has reported for 2 hours (the phone died, the app was killed) and deletes
-- their points. Run from start_live, so the table cleans itself without a scheduler.
create function public._cleanup() returns void
language sql security definer set search_path = public, extensions as $$
  delete from live_points where session_id in (select id from live_sessions where ended_at is null and last_at < now() - interval '2 hours');
  update live_sessions set ended_at = last_at where ended_at is null and last_at < now() - interval '2 hours';
  delete from invites where expires_at < now() - interval '1 day';
$$;

-- ---------------------------------------------------------------- profile and privacy

create function public.my_profile() returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select to_jsonb(p) - 'created_at' from profiles p where id = _me();
$$;

create function public.set_profile(p_first_name text, p_color text, p_adult boolean) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me();
begin
  insert into profiles (id, first_name, color, adult) values (me, trim(p_first_name), p_color, p_adult)
  on conflict (id) do update set first_name = excluded.first_name, color = excluded.color, adult = excluded.adult;
  return my_profile();
end $$;

create function public.set_privacy(p_invisible boolean, p_share_friends boolean, p_count_in_areas boolean, p_show_on_boards boolean, p_hide_m int) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
begin
  update profiles set invisible = p_invisible, share_friends = p_share_friends, count_in_areas = p_count_in_areas,
    show_on_boards = p_show_on_boards, hide_m = p_hide_m
  where id = _me();
  return my_profile();
end $$;

-- Deletes the account and everything that belongs to it.
create function public.delete_me() returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from auth.users where id = _me();
end $$;

-- ---------------------------------------------------------------- friends, invites, blocks

create function public.create_invite(p_group uuid default null) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me(); v text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if not exists (select 1 from profiles where id = me) then raise exception 'Set up your profile first'; end if;
  if p_group is not null and not exists (select 1 from group_members where group_id = p_group and user_id = me and status = 'joined') then
    raise exception 'Not in this group';
  end if;
  loop
    v := (select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '') from generate_series(1, 8));
    exit when not exists (select 1 from invites where code = v);
  end loop;
  insert into invites (code, owner, group_id) values (v, me, p_group);
  return v;
end $$;

-- Accepting a friend invite makes you friends at once: the inviter agreed by sharing it, you by opening it.
create function public.accept_invite(p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me(); i invites; g groups; owner_name text;
begin
  select * into i from invites where code = upper(trim(p_code)) and expires_at > now();
  if not found or i.owner = me or _blocked(me, i.owner) then raise exception 'This invite has expired or isn''t valid' using errcode = 'P0002'; end if;
  if not exists (select 1 from profiles where id = me) then raise exception 'Set up your profile first'; end if;
  select first_name into owner_name from profiles where id = i.owner;
  if i.group_id is null then
    insert into friendships (a, b) values (least(me, i.owner), greatest(me, i.owner)) on conflict do nothing;
    return jsonb_build_object('kind', 'friend', 'name', owner_name, 'user_id', i.owner);
  end if;
  select * into g from groups where id = i.group_id and ended_at is null;
  if not found then raise exception 'This group walk has ended' using errcode = 'P0002'; end if;
  insert into group_members (group_id, user_id, status) values (g.id, me, 'joined')
  on conflict (group_id, user_id) do update set status = 'joined';
  return jsonb_build_object('kind', 'group', 'name', g.name, 'group_id', g.id, 'by', owner_name);
end $$;

create function public.my_friends() returns table (user_id uuid, first_name text, color text, live boolean, sport text, since timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  with me as (select _me() as id)
  select p.id, p.first_name, p.color,
         exists (select 1 from live_sessions s where s.user_id = p.id and p.share_friends and _shareable(s, p)),
         (select s.sport from live_sessions s where s.user_id = p.id and p.share_friends and _shareable(s, p) limit 1),
         f.created_at
  from me, friendships f join profiles p on p.id = case when f.a = (select id from me) then f.b else f.a end
  where (f.a = me.id or f.b = me.id) and not _blocked(me.id, p.id)
  order by 4 desc, p.first_name;
$$;

create function public.remove_friend(p_user uuid) returns void
language sql security definer set search_path = public, extensions as $$
  delete from friendships where a = least(_me(), p_user) and b = greatest(_me(), p_user);
$$;

-- Blocking also ends the friendship. A blocked person can't see you, cheer you or use your invites.
create function public.block_user(p_user uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me();
begin
  if p_user = me then return; end if;
  insert into blocks (blocker, blocked) values (me, p_user) on conflict do nothing;
  delete from friendships where a = least(me, p_user) and b = greatest(me, p_user);
end $$;

create function public.unblock_user(p_user uuid) returns void
language sql security definer set search_path = public, extensions as $$
  delete from blocks where blocker = _me() and blocked = p_user;
$$;

create function public.my_blocks() returns table (user_id uuid, first_name text)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, p.first_name from blocks b join profiles p on p.id = b.blocked where b.blocker = _me() order by b.created_at desc;
$$;

-- ---------------------------------------------------------------- live sessions

create function public.start_live(p_sport text, p_lat float8, p_lon float8, p_group uuid default null) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me(); pt geography := _pt(p_lat, p_lon); grp uuid := null; v uuid;
begin
  if not exists (select 1 from profiles where id = me) then raise exception 'Set up your profile first'; end if;
  perform _cleanup();
  delete from live_points where session_id in (select id from live_sessions where user_id = me and ended_at is null);
  update live_sessions set ended_at = now() where user_id = me and ended_at is null;
  if p_group is not null and exists (
    select 1 from group_members m join groups g on g.id = m.group_id
    where m.group_id = p_group and m.user_id = me and m.status = 'joined' and g.ended_at is null
  ) then grp := p_group; end if;
  insert into live_sessions (user_id, sport, group_id, start_geog, last_geog) values (me, p_sport, grp, pt, pt) returning id into v;
  return v;
end $$;

-- Called every few seconds during a workout. Ignores reports that come too fast or imply an
-- impossible jump, and feeds the anonymous area statistics for people who allow it.
create function public.report_live(p_session uuid, p_lat float8, p_lon float8, p_meters real, p_secs int) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  me uuid := _me(); s live_sessions; p profiles; pt geography := _pt(p_lat, p_lon);
  v_cell text; v_hour timestamptz; inserted int; delta real; dt float8;
begin
  select * into s from live_sessions where id = p_session and user_id = me and ended_at is null;
  if not found then return; end if;
  dt := extract(epoch from now() - s.last_at);
  if dt < 3 then return; end if;
  if st_distance(s.last_geog, pt) / greatest(dt, 1) > 50 then return; end if;
  insert into live_points (session_id, geog) values (s.id, pt);
  delta := greatest(0, least(coalesce(p_meters, 0) - s.meters, 2000));
  update live_sessions set last_at = now(), last_geog = pt,
    meters = greatest(meters, least(coalesce(p_meters, 0), 500000)), secs = greatest(secs, least(coalesce(p_secs, 0), 172800))
  where id = s.id;

  select * into p from profiles where id = me;
  if p.count_in_areas and not p.invisible then
    v_cell := st_geohash(pt::geometry, 6);
    v_hour := date_trunc('hour', now());
    insert into session_cells (session_id, cell, hour) values (s.id, v_cell, v_hour) on conflict do nothing;
    get diagnostics inserted = row_count;
    if inserted > 0 then
      insert into area_hours as ah (cell, hour, users) values (v_cell, v_hour, 1)
      on conflict on constraint area_hours_pkey do update set users = ah.users + 1;
    end if;
    if delta > 0 then
      insert into area_month as am (cell, month, user_id, meters) values (v_cell, date_trunc('month', now())::date, me, delta)
      on conflict on constraint area_month_pkey do update set meters = am.meters + excluded.meters;
    end if;
  end if;
end $$;

-- Ends the workout and deletes its points: nobody can see the route afterwards.
create function public.end_live(p_session uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me();
begin
  update live_sessions set ended_at = now() where id = p_session and user_id = me and ended_at is null;
  delete from live_points where session_id = p_session and exists (select 1 from live_sessions where id = p_session and user_id = me);
end $$;

create function public.friends_live() returns table (
  user_id uuid, first_name text, color text, sport text, started_at timestamptz, meters real, secs int, lat float8, lon float8, trail jsonb
)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, p.first_name, p.color, s.sport, s.started_at, s.meters, s.secs,
         st_y(s.last_geog::geometry), st_x(s.last_geog::geometry), _trail(s.id, p.hide_m)
  from live_sessions s join profiles p on p.id = s.user_id
  where s.user_id <> _me() and _friends(_me(), s.user_id) and not _blocked(_me(), s.user_id)
    and p.share_friends and _shareable(s, p)
  order by s.started_at;
$$;

-- ---------------------------------------------------------------- areas (anonymous)

create function public.areas_nearby(p_lat float8, p_lon float8, p_km float8 default 3) returns table (
  cell text, lat float8, lon float8, walking int, running int, cycling int, total int
)
language sql stable security definer set search_path = public, extensions as $$
  select c.cell, st_y(st_pointfromgeohash(c.cell)), st_x(st_pointfromgeohash(c.cell)), c.walking, c.running, c.cycling, c.total
  from (
    select st_geohash(s.last_geog::geometry, 6) as cell,
           (count(*) filter (where s.sport = 'walk'))::int as walking,
           (count(*) filter (where s.sport = 'run'))::int as running,
           (count(*) filter (where s.sport = 'cycle'))::int as cycling,
           count(*)::int as total
    from live_sessions s join profiles p on p.id = s.user_id
    where s.ended_at is null and s.last_at > now() - interval '10 minutes'
      and p.count_in_areas and not p.invisible
      and st_dwithin(s.last_geog, _pt(p_lat, p_lon), least(p_km, 20) * 1000)
    group by 1
    having count(*) >= 3
  ) c
  order by c.total desc
  limit 30;
$$;

create function public.area_detail(p_cell text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare me uuid := _me(); now_counts jsonb; hours jsonb; board jsonb; mine jsonb; m date := date_trunc('month', now())::date;
begin
  if p_cell !~ '^[0-9b-hjkmnp-z]{6}$' then raise exception 'Bad area' using errcode = '22023'; end if;
  select case when count(*) >= 3 then jsonb_build_object(
           'walking', count(*) filter (where s.sport = 'walk'), 'running', count(*) filter (where s.sport = 'run'),
           'cycling', count(*) filter (where s.sport = 'cycle'), 'total', count(*))
         else null end
    into now_counts
  from live_sessions s join profiles p on p.id = s.user_id
  where s.ended_at is null and s.last_at > now() - interval '10 minutes' and p.count_in_areas and not p.invisible
    and st_geohash(s.last_geog::geometry, 6) = p_cell;

  select jsonb_agg(jsonb_build_object('hour', h, 'avg', round(avg_users::numeric, 2)) order by h) into hours
  from (select extract(hour from hour)::int as h, sum(users) / 28.0 as avg_users
        from area_hours where cell = p_cell and hour > now() - interval '28 days' group by 1) x;

  select jsonb_agg(jsonb_build_object('rank', rk, 'first_name', first_name, 'color', color, 'meters', round(meters::numeric), 'me', is_me) order by rk) into board
  from (select rank() over (order by a.meters desc) as rk, p.first_name, p.color, a.meters, a.user_id = me as is_me, p.show_on_boards
        from area_month a join profiles p on p.id = a.user_id where a.cell = p_cell and a.month = m) r
  where r.show_on_boards and r.rk <= 10;

  select jsonb_build_object('rank', rk, 'meters', round(meters::numeric)) into mine
  from (select user_id, meters, rank() over (order by meters desc) as rk from area_month where cell = p_cell and month = m) r
  where r.user_id = me;

  return jsonb_build_object('cell', p_cell, 'lat', st_y(st_pointfromgeohash(p_cell)), 'lon', st_x(st_pointfromgeohash(p_cell)),
    'now', now_counts, 'hours', coalesce(hours, '[]'::jsonb), 'board', coalesce(board, '[]'::jsonb), 'me', mine);
end $$;

-- ---------------------------------------------------------------- groups

create function public.create_group(p_name text, p_sport text, p_starts_at timestamptz, p_goal_m int, p_invitees uuid[]) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me(); v uuid; u uuid;
begin
  if not exists (select 1 from profiles where id = me) then raise exception 'Set up your profile first'; end if;
  insert into groups (owner, name, sport, starts_at, goal_m) values (me, trim(p_name), p_sport, coalesce(p_starts_at, now()), p_goal_m) returning id into v;
  insert into group_members (group_id, user_id, status) values (v, me, 'joined');
  foreach u in array coalesce(p_invitees, '{}') loop
    if u <> me and _friends(me, u) and not _blocked(me, u) then
      insert into group_members (group_id, user_id, status) values (v, u, 'invited') on conflict do nothing;
    end if;
  end loop;
  return v;
end $$;

create function public.join_group(p_group uuid) returns void
language sql security definer set search_path = public, extensions as $$
  update group_members set status = 'joined' where group_id = p_group and user_id = _me() and status in ('invited', 'left');
$$;

create function public.leave_group(p_group uuid) returns void
language sql security definer set search_path = public, extensions as $$
  update group_members set status = 'left' where group_id = p_group and user_id = _me();
$$;

create function public.end_group(p_group uuid) returns void
language sql security definer set search_path = public, extensions as $$
  update groups set ended_at = now() where id = p_group and owner = _me() and ended_at is null;
$$;

-- Groups you're invited to or in that haven't ended (and started less than 12 hours ago).
create function public.my_groups() returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', g.id, 'name', g.name, 'sport', g.sport, 'starts_at', g.starts_at, 'goal_m', g.goal_m, 'status', m.status,
    'owner', (select first_name from profiles where id = g.owner), 'mine', g.owner = _me(),
    'joined', (select count(*) from group_members x where x.group_id = g.id and x.status = 'joined')
  ) order by g.starts_at), '[]'::jsonb)
  from groups g join group_members m on m.group_id = g.id and m.user_id = _me() and m.status in ('invited', 'joined')
  where g.ended_at is null and g.starts_at > now() - interval '12 hours';
$$;

-- A group's live view: every member with their distance in this group, and the positions of members
-- who are working out with the group right now (same rules as for friends: adults, not invisible,
-- not near their start, nobody you've blocked or who blocked you).
create function public.group_detail(p_group uuid) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare me uuid := _me(); g groups; members jsonb; total real;
begin
  select * into g from groups where id = p_group;
  if not found or not exists (select 1 from group_members where group_id = p_group and user_id = me and status in ('invited', 'joined')) then
    raise exception 'Group not found' using errcode = 'P0002';
  end if;
  select coalesce(sum(meters), 0) into total from live_sessions where group_id = p_group;
  select jsonb_agg(jsonb_build_object(
    'user_id', p.id, 'first_name', p.first_name, 'color', p.color, 'status', m.status, 'me', p.id = me,
    'meters', coalesce((select sum(meters) from live_sessions s where s.group_id = p_group and s.user_id = p.id), 0),
    'live', ls.id is not null,
    'lat', case when ls.id is not null then st_y(ls.last_geog::geometry) end,
    'lon', case when ls.id is not null then st_x(ls.last_geog::geometry) end,
    'trail', case when ls.id is not null then _trail(ls.id, p.hide_m) else '[]'::jsonb end
  ) order by p.id = me desc, p.first_name) into members
  from group_members m join profiles p on p.id = m.user_id
  left join lateral (
    select s.* from live_sessions s
    where s.user_id = p.id and s.group_id = p_group and s.ended_at is null
      and (p.id = me or (_shareable(s, p) and not _blocked(me, p.id)))
    limit 1
  ) ls on true
  where m.group_id = p_group and m.status = 'joined';
  return jsonb_build_object('id', g.id, 'name', g.name, 'sport', g.sport, 'starts_at', g.starts_at, 'goal_m', g.goal_m,
    'ended', g.ended_at is not null, 'mine', g.owner = me, 'total_m', round(total::numeric), 'members', coalesce(members, '[]'::jsonb));
end $$;

-- ---------------------------------------------------------------- cheers

-- One cheer per person per minute, only to a friend or group-mate who is working out right now.
create function public.send_cheer(p_to uuid) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare me uuid := _me();
begin
  if p_to = me or _blocked(me, p_to) then return false; end if;
  if not exists (select 1 from live_sessions s where s.user_id = p_to and s.ended_at is null and s.last_at > now() - interval '10 minutes') then return false; end if;
  if not (_friends(me, p_to) or exists (
    select 1 from live_sessions s join group_members a on a.group_id = s.group_id and a.user_id = me and a.status = 'joined'
    where s.user_id = p_to and s.ended_at is null
  )) then return false; end if;
  if exists (select 1 from cheers where from_id = me and to_id = p_to and created_at > now() - interval '1 minute') then return false; end if;
  insert into cheers (from_id, to_id) values (me, p_to);
  return true;
end $$;

create function public.my_cheers(p_since timestamptz) returns table (first_name text, color text, at timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  select p.first_name, p.color, c.created_at from cheers c join profiles p on p.id = c.from_id
  where c.to_id = _me() and c.created_at > p_since and not _blocked(_me(), c.from_id)
  order by c.created_at limit 20;
$$;

-- ---------------------------------------------------------------- access

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.my_profile(), public.set_profile(text, text, boolean), public.set_privacy(boolean, boolean, boolean, boolean, int), public.delete_me(),
  public.create_invite(uuid), public.accept_invite(text), public.my_friends(), public.remove_friend(uuid),
  public.block_user(uuid), public.unblock_user(uuid), public.my_blocks(),
  public.start_live(text, float8, float8, uuid), public.report_live(uuid, float8, float8, real, int), public.end_live(uuid),
  public.friends_live(), public.areas_nearby(float8, float8, float8), public.area_detail(text),
  public.create_group(text, text, timestamptz, int, uuid[]), public.join_group(uuid), public.leave_group(uuid), public.end_group(uuid),
  public.my_groups(), public.group_detail(uuid), public.send_cheer(uuid), public.my_cheers(timestamptz)
to authenticated;
