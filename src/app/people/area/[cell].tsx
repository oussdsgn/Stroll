import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, GlassButton } from '@/components/glass';
import { BackIcon } from '@/components/icons';
import { PeopleMap } from '@/components/people-map';
import { BigButton, T } from '@/components/ui';
import { C, R, TYPE } from '@/constants/theme';
import * as S from '@/lib/social';
import { usePoll } from '@/lib/social-context';
import { countsLine, km } from '@/lib/social-format';
import { useNow } from '@/lib/use-now';

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 6:00 to 22:00

/** A busy area: how many are active now, when it's usually busy, and the opt-in monthly leaderboard. */
export default function AreaScreen() {
  const insets = useSafeAreaInsets();
  const { cell } = useLocalSearchParams<{ cell: string }>();
  const { data: a, error } = usePoll(() => S.areaDetail(cell), 30000, [cell]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/people'));
  const byHour = new Map((a?.hours ?? []).map((h) => [h.hour, h.avg]));
  const peak = Math.max(1, ...HOURS.map((h) => byHour.get(h) ?? 0));
  const now = useNow(60_000);
  const nowHour = new Date(now).getHours();
  const quiet = HOURS.filter((h) => (byHour.get(h) ?? 0) <= peak * 0.25);

  return (
    <View style={{ flex: 1, backgroundColor: C.mapBg }}>
      <View style={{ height: 420 }}>
        <PeopleMap areas={a ? [{ id: a.cell, pos: [a.lat, a.lon], total: a.now?.total ?? 3, label: a.now ? `${a.now.total} active now` : 'Quiet now', sub: a.now ? countsLine(a.now) : 'fewer than 3 people' }] : []} creditTop={insets.top + 70} fitPadding={{ top: 100, right: 60, bottom: 100, left: 60 }} style={StyleSheet.absoluteFill} />
        <View style={[styles.top, { top: insets.top + 12 }]}>
          <GlassButton label="Back" onPress={back}>
            <BackIcon color={C.ink} />
          </GlassButton>
        </View>
      </View>
      <Glass tone="sheet" radius={R.sheet} style={styles.sheet}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 96, gap: 14 }}>
          <T w="heavy" style={{ fontSize: TYPE.title }}>
            Busy area
          </T>
          {error ? <T style={{ color: C.pink }}>{error}</T> : null}
          <T w="semi" style={{ color: C.muted }}>
            {a?.now ? countsLine(a.now) : 'Fewer than 3 people active here right now.'}
          </T>

          <View style={styles.between}>
            <T w="heavy" style={{ fontSize: TYPE.heading }}>
              Busy through the day
            </T>
            {quiet.length && a?.hours.length ? (
              <T style={{ fontSize: TYPE.label, color: C.muted }}>Quietest around {quiet[0]}:00</T>
            ) : null}
          </View>
          {a?.hours.length ? (
            <>
              <View style={styles.bars} accessibilityLabel="Typical number of people by hour, 6:00 to 22:00">
                {HOURS.map((h) => (
                  <View key={h} style={[styles.bar, { height: `${Math.max(6, ((byHour.get(h) ?? 0) / peak) * 100)}%` }, h === nowHour && { backgroundColor: C.purple }]} />
                ))}
              </View>
              <View style={styles.between}>
                <T style={{ fontSize: TYPE.micro, color: C.muted }}>6:00</T>
                <T style={{ fontSize: TYPE.micro, color: C.muted }}>22:00</T>
              </View>
            </>
          ) : (
            <T style={{ fontSize: TYPE.label, color: C.muted }}>Not enough history yet. This fills in over the next few weeks.</T>
          )}

          <View style={styles.between}>
            <T w="heavy" style={{ fontSize: TYPE.heading }}>
              Top this month
            </T>
            <T style={{ fontSize: TYPE.label, color: C.muted }}>people who opted in</T>
          </View>
          {(a?.board ?? []).map((r) => (
            <View key={`${r.rank}-${r.first_name}`} style={[styles.rank, r.me && styles.mine]}>
              <T w="heavy" style={{ width: 22 }}>
                {r.rank}
              </T>
              <View style={[styles.ini, { backgroundColor: r.color }]}>
                <T w="heavy" style={{ color: C.white, fontSize: TYPE.label }}>
                  {r.first_name[0]}
                </T>
              </View>
              <T w="heavy" style={{ flex: 1 }}>
                {r.me ? 'You' : r.first_name}
              </T>
              <T w="heavy">{km(r.meters)}</T>
            </View>
          ))}
          {a?.me && !(a.board ?? []).some((r) => r.me) ? (
            <View style={[styles.rank, styles.mine]}>
              <T w="heavy" style={{ width: 22 }}>
                {a.me.rank}
              </T>
              <T w="heavy" style={{ flex: 1 }}>
                You
              </T>
              <T w="heavy">{km(a.me.meters)}</T>
            </View>
          ) : null}
          {!(a?.board ?? []).length && !a?.me ? <T style={{ fontSize: TYPE.label, color: C.muted }}>Nobody on the board yet this month.</T> : null}
        </ScrollView>
        <BigButton label="Start a workout here" onPress={() => router.push('/start')} style={[styles.go, { bottom: insets.bottom + 20 }]} />
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row' },
  sheet: { flex: 1, marginTop: -40, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 64 },
  bar: { flex: 1, borderRadius: R.xs, backgroundColor: 'rgba(123,108,246,0.28)' },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: R.sm },
  mine: { backgroundColor: 'rgba(123,108,246,0.12)' },
  ini: { width: 28, height: 28, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  go: { position: 'absolute', left: 20, right: 20 },
});
