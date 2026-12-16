import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, GlassButton } from '@/components/glass';
import { BackIcon, HandIcon } from '@/components/icons';
import { PeopleMap } from '@/components/people-map';
import { BigButton, T } from '@/components/ui';
import { C, frost, R, TYPE } from '@/constants/theme';
import { mmss, SPORTS } from '@/lib/game';
import * as S from '@/lib/social';
import { usePoll } from '@/lib/social-context';
import { km, liveLabel, minutesSince } from '@/lib/social-format';
import { useNow } from '@/lib/use-now';

/** One friend's live workout: their dot and trail, their numbers, and a cheer. */
export default function FriendLive() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow(15_000);
  const live = usePoll(S.friendsLive, 5000, []);
  const [cheer, setCheer] = useState<'idle' | 'sent' | 'wait'>('idle');
  const p = live.data?.find((x) => x.user_id === id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));

  const send = async () => {
    const ok = await S.sendCheer(id).catch(() => false);
    setCheer(ok ? 'sent' : 'wait');
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.mapBg }}>
      <PeopleMap people={p ? [{ id: p.user_id, initial: p.first_name[0].toUpperCase(), color: p.color, pos: [p.lat, p.lon], trail: p.trail }] : []} creditTop={insets.top + 70} fitPadding={{ top: 120, right: 60, bottom: 380, left: 60 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.top, { top: insets.top + 12 }]}>
        <GlassButton label="Back to People" onPress={back}>
          <BackIcon color={C.ink} />
        </GlassButton>
        {p ? (
          <Glass radius={R.pill} style={styles.chip}>
            <View style={styles.liveDot} />
            <T w="heavy">Live now</T>
          </Glass>
        ) : null}
      </View>

      <Glass tone="sheet" radius={R.sheet} style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
        {p ? (
          <>
            <View style={styles.row}>
              <View style={[styles.ava, { backgroundColor: p.color }]}>
                <T w="heavy" style={{ color: C.white, fontSize: TYPE.stat }}>
                  {p.first_name[0].toUpperCase()}
                </T>
              </View>
              <View style={{ flex: 1 }}>
                <T w="heavy" style={{ fontSize: TYPE.stat }}>
                  {p.first_name}
                </T>
                <T w="semi" style={{ color: C.muted }}>
                  {SPORTS[p.sport].verb} for {minutesSince(p.started_at, now)} min
                </T>
              </View>
            </View>
            <View style={styles.tiles}>
              <Tile label="Distance" value={km(p.meters)} />
              <Tile label={p.sport === 'run' ? 'Pace' : p.sport === 'cycle' ? 'Speed' : 'Status'} value={liveLabel(p.sport, p.meters, p.secs)} />
              <Tile label="Time" value={mmss(p.secs)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <BigButton label={cheer === 'sent' ? 'Cheer sent' : cheer === 'wait' ? 'Wait a minute' : `Cheer ${p.first_name} on`} icon={<HandIcon color={C.ink} />} disabled={cheer !== 'idle'} onPress={send} style={{ flex: 1 }} />
              <BigButton label="Walk together" variant="white" onPress={() => router.push({ pathname: '/people/group/new', params: { with: p.user_id } })} style={{ paddingHorizontal: 18 }} />
            </View>
          </>
        ) : (
          <View style={{ gap: 6, paddingVertical: 8 }}>
            <T w="heavy" style={{ fontSize: TYPE.heading }}>
              {live.data ? 'Not working out right now' : 'Loading…'}
            </T>
            <T w="semi" style={{ color: C.muted, lineHeight: 20 }}>
              You see a friend only while they’re working out, and only away from where they started.
            </T>
          </View>
        )}
        <T w="semi" style={{ fontSize: TYPE.label, color: C.muted, lineHeight: 17 }}>
          The first and last part of every route stay hidden, so nobody sees where a friend starts or finishes.
        </T>
      </Glass>
    </View>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <T style={{ fontSize: TYPE.micro, color: C.muted }}>{label}</T>
      <T w="heavy" style={{ fontSize: TYPE.heading }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  liveDot: { width: 9, height: 9, borderRadius: R.pill, backgroundColor: C.pink },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: 20, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ava: { width: 54, height: 54, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { ...frost, flex: 1, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 10 },
});
