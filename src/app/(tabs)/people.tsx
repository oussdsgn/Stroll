import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BlurredPark, Glass, GlassButton, GlassScreen } from '@/components/glass';
import { ArrowIcon, EyeOffIcon, HandIcon, PeopleIcon, ShieldIcon, UserPlusIcon } from '@/components/icons';
import { PeopleMap, type MapArea, type MapPerson } from '@/components/people-map';
import { BigButton, T } from '@/components/ui';
import { C, R, TAB_SPACE, TYPE } from '@/constants/theme';
import { SPORTS } from '@/lib/game';
import * as S from '@/lib/social';
import { usePoll, useSocial, whereAmI } from '@/lib/social-context';
import { countsLine, distanceKm, km, liveLabel, minutesSince } from '@/lib/social-format';
import { useNow } from '@/lib/use-now';

type Mode = 'friends' | 'nearby';

export default function People() {
  const insets = useSafeAreaInsets();
  const { available, profile } = useSocial();
  if (!available) return <Intro insets={insets.top} title="Live together isn’t set up in this build" body="This version of Stroll was built without a Live together server. Everything else works as usual." />;
  if (profile === undefined) return <GlassScreen backdrop={<BlurredPark shift={0.5} />}><View /></GlassScreen>;
  if (!profile) return <Intro insets={insets.top} title="Walk with friends, live" body="See friends on the map while they work out, cheer them on, and walk together as a group. Your location is only shared during workouts, never where you start or finish." cta />;
  return <PeopleLive />;
}

function Intro({ insets, title, body, cta }: { insets: number; title: string; body: string; cta?: boolean }) {
  return (
    <GlassScreen backdrop={<BlurredPark shift={0.5} />}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20, paddingTop: insets }}>
        <Glass radius={R.lg} style={{ padding: 22, gap: 12, alignItems: 'center' }}>
          <View style={styles.introIcon}>
            <PeopleIcon size={30} color={C.white} />
          </View>
          <T w="heavy" style={{ fontSize: TYPE.title, textAlign: 'center', lineHeight: 34 }}>
            {title}
          </T>
          <T w="semi" style={{ fontSize: TYPE.body, color: C.muted, textAlign: 'center', lineHeight: 21 }}>
            {body}
          </T>
          {cta ? <BigButton label="Join Live together" variant="purple" onPress={() => router.push('/people/sign-in')} style={{ alignSelf: 'stretch', marginTop: 6 }} /> : null}
        </Glass>
      </View>
    </GlassScreen>
  );
}

function PeopleLive() {
  const insets = useSafeAreaInsets();
  const { profile } = useSocial();
  const now = useNow(30_000);
  const [mode, setMode] = useState<Mode>('friends');
  const [me, setMe] = useState<S.LatLon | null>(null);
  const [cheered, setCheered] = useState<Record<string, boolean>>({});

  useFocusEffect(
    useCallback(() => {
      let on = true;
      whereAmI().then((p) => on && setMe(p));
      return () => {
        on = false;
      };
    }, []),
  );

  const live = usePoll(() => (mode === 'friends' ? S.friendsLive() : Promise.resolve([])), 8000, [mode]);
  const areas = usePoll(() => (mode === 'nearby' && me ? S.areasNearby(me) : Promise.resolve([] as S.Area[])), 30000, [mode, me?.[0], me?.[1]]);
  const friends = usePoll(S.myFriends, 60000, []);
  const groups = usePoll(S.myGroups, 30000, []);

  const people: MapPerson[] = (live.data ?? []).map((p) => ({ id: p.user_id, initial: p.first_name[0].toUpperCase(), color: p.color, pos: [p.lat, p.lon], trail: p.trail, label: `${p.first_name} · ${liveLabel(p.sport, p.meters, p.secs)}` }));
  const mapAreas: MapArea[] = (areas.data ?? []).map((a) => ({ id: a.cell, pos: [a.lat, a.lon], total: a.total, label: `${a.total} active`, sub: countsLine(a) }));
  const friendCount = friends.data?.length ?? 0;

  const cheer = async (id: string) => {
    const ok = await S.sendCheer(id).catch(() => false);
    if (ok) setCheered((c) => ({ ...c, [id]: true }));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.mapBg }}>
      <PeopleMap
        people={mode === 'friends' ? people : []}
        areas={mode === 'nearby' ? mapAreas : []}
        me={me}
        onPerson={(id) => router.push({ pathname: '/people/friend/[id]', params: { id } })}
        onArea={(cell) => router.push({ pathname: '/people/area/[cell]', params: { cell } })}
        creditTop={insets.top + 112}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.top, { top: insets.top + 12 }]}>
        <GlassButton label="Sharing and privacy" style={styles.mapBtn} onPress={() => router.push('/people/privacy')}>
          <ShieldIcon color={C.ink} />
        </GlassButton>
        <Glass radius={R.pill} style={styles.seg}>
          {(['friends', 'nearby'] as Mode[]).map((m) => (
            <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => setMode(m)} style={[styles.segItem, mode === m && { backgroundColor: C.ink }]}>
              <T w="heavy" style={{ fontSize: TYPE.body, color: mode === m ? C.white : C.ink }}>
                {m === 'friends' ? `Friends${people.length ? ` · ${people.length}` : ''}` : 'Nearby'}
              </T>
            </Pressable>
          ))}
        </Glass>
        <GlassButton label="Friends and invites" style={styles.mapBtn} onPress={() => router.push('/people/friends')}>
          <UserPlusIcon color={C.ink} />
        </GlassButton>
      </View>
      <View style={[styles.chipRow, { top: insets.top + 70 }]} pointerEvents="none">
        <Glass radius={R.pill} style={styles.chip}>
          {profile?.invisible ? <EyeOffIcon size={14} color={C.purpleDeep} /> : <View style={[styles.dot, { backgroundColor: mode === 'nearby' ? C.purple : '#7FB51E' }]} />}
          <T style={{ fontSize: TYPE.label, color: C.muted }}>
            {profile?.invisible
              ? 'You’re invisible. Nobody sees you.'
              : mode === 'nearby'
                ? 'Counts per area only. Nobody’s spot is shown.'
                : profile?.adult
                  ? `${friendCount} ${friendCount === 1 ? 'friend sees' : 'friends see'} you during workouts`
                  : 'Under 18: your position is never shared'}
          </T>
        </Glass>
      </View>

      <View style={[styles.bottom, { bottom: TAB_SPACE + insets.bottom }]}>
        {(groups.data ?? []).slice(0, 1).map((g) => (
          <Pressable key={g.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/people/group/[id]', params: { id: g.id } })} style={{ marginHorizontal: 16 }}>
            <Glass tone="purple" radius={R.lg} interactive style={styles.groupCard}>
              <PeopleIcon size={22} color={C.lime} />
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ color: C.white, fontSize: TYPE.body }} numberOfLines={1}>
                  {g.name}
                </T>
                <T w="semi" style={{ color: C.lavender, fontSize: TYPE.label }}>
                  {g.status === 'invited' ? `${g.owner} invited you · ${g.joined} going` : `${g.joined} going · ${new Date(g.starts_at) > new Date(now) ? new Date(g.starts_at).toLocaleString('en-US', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : 'now'}`}
                </T>
              </View>
              <View style={styles.cta}>
                <T w="heavy" style={{ fontSize: TYPE.label }}>
                  {g.status === 'invited' ? 'See invite' : 'Open'}
                </T>
              </View>
            </Glass>
          </Pressable>
        ))}

        {mode === 'friends' ? (
          people.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
              {(live.data ?? []).map((p) => (
                <Pressable key={p.user_id} accessibilityRole="button" onPress={() => router.push({ pathname: '/people/friend/[id]', params: { id: p.user_id } })}>
                  <Glass radius={R.lg} interactive style={styles.card}>
                    <View style={[styles.ava, { backgroundColor: p.color }]}>
                      <T w="heavy" style={{ color: C.white }}>
                        {p.first_name[0].toUpperCase()}
                      </T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T w="heavy" style={{ fontSize: TYPE.body }} numberOfLines={1}>
                        {p.first_name} is {SPORTS[p.sport].verb.toLowerCase()}
                      </T>
                      <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }} numberOfLines={1}>
                        {minutesSince(p.started_at, now)} min · {km(p.meters)}
                      </T>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Cheer ${p.first_name} on`} accessibilityState={{ disabled: cheered[p.user_id] }} disabled={cheered[p.user_id]} onPress={() => cheer(p.user_id)} hitSlop={6}>
                      <Glass tone={cheered[p.user_id] ? 'light' : 'lime'} radius={R.pill} style={styles.cheer}>
                        <HandIcon size={16} color={C.ink} />
                        <T w="heavy" style={{ fontSize: TYPE.label }}>
                          {cheered[p.user_id] ? 'Sent' : 'Cheer'}
                        </T>
                      </Glass>
                    </Pressable>
                  </Glass>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Glass radius={R.lg} style={[styles.empty, { marginHorizontal: 16 }]}>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: TYPE.body }}>
                  {friendCount ? 'No friends working out right now' : 'Add your first friend'}
                </T>
                <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                  {friendCount ? 'They show up here as soon as one starts.' : 'Send an invite link. Only people you invite can add you.'}
                </T>
              </View>
              <Pressable accessibilityRole="button" onPress={() => router.push(friendCount ? '/people/group/new' : '/people/friends')} style={styles.cta}>
                <T w="heavy" style={{ fontSize: TYPE.label }}>
                  {friendCount ? 'Group walk' : 'Invite'}
                </T>
              </Pressable>
            </Glass>
          )
        ) : (
          <Glass radius={R.lg} style={{ marginHorizontal: 16, paddingHorizontal: 14, paddingVertical: 6 }}>
            <T w="heavy" style={{ fontSize: TYPE.body, paddingVertical: 6 }}>
              {me ? 'Busy right now' : 'Turn on location to see busy areas near you'}
            </T>
            {me && !(areas.data ?? []).length ? (
              <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, paddingBottom: 8 }}>
                No busy areas within 3 km. An area shows once 3 or more people are active there.
              </T>
            ) : null}
            {(areas.data ?? []).slice(0, 3).map((a, i) => (
              <Pressable key={a.cell} accessibilityRole="button" onPress={() => router.push({ pathname: '/people/area/[cell]', params: { cell: a.cell } })} style={[styles.areaRow, i > 0 && styles.sep]}>
                <View style={[styles.count, { opacity: 0.55 + 0.45 * Math.min(1, a.total / 12) }]}>
                  <T w="heavy" style={{ color: C.white }}>
                    {a.total}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T w="heavy" style={{ fontSize: TYPE.body }}>
                    {countsLine(a)}
                  </T>
                  <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
                    {me ? `${distanceKm(me, [a.lat, a.lon])} away` : ''}
                  </T>
                </View>
                <ArrowIcon size={18} color={C.ink} />
              </Pressable>
            ))}
          </Glass>
        )}
      </View>
    </View>
  );
}

const MAP_FILL = 'rgba(250,250,252,0.92)';

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  // the map is a native GL view the blur can't see, so controls over it need their own fill
  seg: { flexDirection: 'row', padding: 4, backgroundColor: MAP_FILL },
  segItem: { borderRadius: R.pill, paddingHorizontal: 16, paddingVertical: 9 },
  chipRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 7, backgroundColor: MAP_FILL },
  mapBtn: { backgroundColor: MAP_FILL, borderRadius: R.pill },
  dot: { width: 8, height: 8, borderRadius: R.pill },
  bottom: { position: 'absolute', left: 0, right: 0, gap: 10, paddingBottom: 10 },
  card: { width: 268, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  ava: { width: 44, height: 44, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  cheer: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 11, paddingVertical: 8 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  cta: { backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 13, paddingVertical: 8 },
  groupCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  areaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  sep: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.8)' },
  count: { width: 40, height: 40, borderRadius: R.sm, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' },
  introIcon: { width: 64, height: 64, borderRadius: R.pill, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center' },
});
