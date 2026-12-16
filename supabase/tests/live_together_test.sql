\set ON_ERROR_STOP 0
\pset footer off
-- users: A Ali, B Bea, C Cal, D Dee (stranger), E Eve (minor)
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d'),('00000000-0000-0000-0000-00000000000e');
create function pg_temp.as_user(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000'||u, false) $$;
-- helper to step time: push a user's open session last_at 10 s into the past (superuser only)
create function pg_temp.tick() returns void language sql as $$ update live_sessions set last_at = last_at - interval '10 seconds' where ended_at is null $$;

set role authenticated;
select pg_temp.as_user('0a'); select (set_profile('Ali', '#7B6CF6', true))->>'first_name' as profile_a;
select pg_temp.as_user('0b'); select (set_profile('Bea', '#E0457A', true))->>'first_name' as profile_b;
select pg_temp.as_user('0c'); select (set_profile('Cal', '#3AA7E0', true))->>'first_name' as profile_c;
select pg_temp.as_user('0d'); select (set_profile('Dee', '#F08A3E', true))->>'first_name' as profile_d;
select pg_temp.as_user('0e'); select (set_profile('Eve', '#6FA316', false))->>'first_name' as profile_e;

\echo '--- direct table access is refused'
select count(*) from profiles;
select * from live_points limit 1;
select public._trail(gen_random_uuid(), 200);

\echo '--- A invites; B, C and E accept'
select pg_temp.as_user('0a'); select create_invite() as code \gset
select pg_temp.as_user('0b'); select accept_invite(:'code')->>'kind' as b_accept;
select pg_temp.as_user('0c'); select accept_invite(:'code')->>'kind' as c_accept;
select pg_temp.as_user('0e'); select create_invite() as code_e \gset
select pg_temp.as_user('0b'); select accept_invite(:'code_e')->>'kind' as b_accepts_e;
select pg_temp.as_user('0a'); select accept_invite(:'code')->>'kind' as own_invite_should_fail;
select pg_temp.as_user('0b'); select first_name from my_friends();

\echo '--- A starts a walk at Hyde Park and moves east 50 m per report'
select pg_temp.as_user('0a'); select start_live('walk', 51.5072, -0.1735) as sa \gset
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'sa', 51.5072, -0.1728, 50, 60);
\echo 'B sees A? (A is 50 m from start: no)'
select pg_temp.as_user('0b'); select first_name, round(meters) m, jsonb_array_length(trail) pts from friends_live();
select pg_temp.as_user('0a');
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'sa', 51.5072, -0.1714, 150, 120);
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'sa', 51.5072, -0.1700, 250, 180);
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'sa', 51.5072, -0.1686, 350, 240);
\echo 'B sees A now (about 340 m from start), trail only beyond 200 m'
select pg_temp.as_user('0b'); select first_name, round(meters) m, round(lat::numeric,4) lat, round(lon::numeric,4) lon, trail from friends_live();
\echo 'D (not a friend) sees nobody'
select pg_temp.as_user('0d'); select count(*) as d_sees from friends_live();
\echo 'impossible jump is ignored (A teleports 5 km)'
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'sa', 51.55, -0.1686, 400, 300);
select pg_temp.as_user('0b'); select round(lat::numeric,4) lat_still from friends_live();

\echo '--- minor E walks; B (friend of E) must not see E'
select pg_temp.as_user('0e'); select start_live('walk', 51.5080, -0.1600) as se \gset
reset role; update live_sessions set start_geog = _pt(51.5080, -0.1660) where id = :'se'; select pg_temp.tick(); set role authenticated;
select pg_temp.as_user('0e'); select report_live(:'se', 51.5080, -0.1600, 420, 300);
select pg_temp.as_user('0b'); select string_agg(first_name, ',') as b_sees from friends_live();

\echo '--- A goes invisible: B sees nobody; back to visible'
select pg_temp.as_user('0a'); select (set_privacy(true, true, true, false, 200))->>'invisible' as inv;
select pg_temp.as_user('0b'); select count(*) as b_sees_while_invisible from friends_live();
select pg_temp.as_user('0a'); select (set_privacy(false, true, true, true, 200))->>'invisible' as inv;

\echo '--- areas: only A, E walking here (2 people) -> no area shown'
select pg_temp.as_user('0d'); select count(*) as areas from areas_nearby(51.5072, -0.17, 3);
\echo 'B, C and D also walk next to A -> one area with 5 (E counts too, anonymously)'
select pg_temp.as_user('0b'); select start_live('run', 51.5072, -0.1690) as sb \gset
select pg_temp.as_user('0c'); select start_live('walk', 51.5073, -0.1688) as sc \gset
select pg_temp.as_user('0d'); select start_live('cycle', 51.5071, -0.1689) as sd \gset
reset role; select pg_temp.tick(); set role authenticated;
select pg_temp.as_user('0b'); select report_live(:'sb', 51.5072, -0.1689, 10, 10);
select pg_temp.as_user('0c'); select report_live(:'sc', 51.5073, -0.1687, 10, 10);
select pg_temp.as_user('0d'); select report_live(:'sd', 51.5071, -0.1688, 10, 10);
select pg_temp.as_user('0d'); select cell, walking, running, cycling, total from areas_nearby(51.5072, -0.17, 3);
select pg_temp.as_user('0d'); select cell from areas_nearby(51.5072, -0.17, 3) limit 1 \gset
select pg_temp.as_user('0a'); select jsonb_pretty(area_detail(:'cell'));

\echo '--- cheers: B->A ok, again within a minute no, D->A no (stranger)'
select pg_temp.as_user('0b'); select send_cheer('00000000-0000-0000-0000-00000000000a') as first, send_cheer('00000000-0000-0000-0000-00000000000a') as again;
select pg_temp.as_user('0d'); select send_cheer('00000000-0000-0000-0000-00000000000a') as stranger;
select pg_temp.as_user('0a'); select first_name from my_cheers(now() - interval '1 hour');

\echo '--- group: A creates with C (friend) and D (not a friend -> skipped); C joins; both walk with the group'
select pg_temp.as_user('0a'); select create_group('Sunday loop', 'walk', now(), 20000, array['00000000-0000-0000-0000-00000000000c','00000000-0000-0000-0000-00000000000d']::uuid[]) as g \gset
select pg_temp.as_user('0c'); select jsonb_array_length(my_groups()) as c_groups, my_groups()->0->>'status' as c_status; select join_group(:'g');
select pg_temp.as_user('0d'); select jsonb_array_length(my_groups()) as d_groups;
select pg_temp.as_user('0a'); select start_live('walk', 51.5072, -0.1735, :'g') as ga \gset
select pg_temp.as_user('0c'); select start_live('walk', 51.5072, -0.1735, :'g') as gc \gset
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0a'); select report_live(:'ga', 51.5072, -0.1700, 240, 200);
reset role; select pg_temp.tick(); set role authenticated; select pg_temp.as_user('0c'); select report_live(:'gc', 51.5072, -0.1730, 35, 200);
select pg_temp.as_user('0c'); select g->>'total_m' total, m->>'first_name' who, m->>'live' live, m->>'lat' is not null as has_pos, m->>'meters' meters from (select group_detail(:'g') g) x, jsonb_array_elements(g->'members') m;
select pg_temp.as_user('0d'); select group_detail(:'g');

\echo '--- block: A blocks B -> B no longer friends with A, sees nothing, cannot cheer'
select pg_temp.as_user('0a'); select block_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.as_user('0b'); select (select count(*) from friends_live() where first_name='Ali') as b_sees_ali, (select count(*) from my_friends() where first_name='Ali') as b_has_ali; select send_cheer('00000000-0000-0000-0000-00000000000a') as cheer_after_block;

\echo '--- end: A ends; points are deleted and C no longer sees A live'
select pg_temp.as_user('0a'); select end_live(:'ga');
reset role; select count(*) as a_points_left from live_points where session_id = :'ga'; set role authenticated;
select pg_temp.as_user('0c'); select string_agg(first_name, ',') as c_sees from friends_live();

\echo '--- delete account'
select pg_temp.as_user('0d'); select delete_me();
reset role; select count(*) as d_profile_left from profiles where first_name='Dee';
