import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { StepsIcon } from '@/components/icons';
import { Card, T, s } from '@/components/ui';
import { C, F, TAB_SPACE } from '@/constants/theme';
import { fmt, kcal, keyToDate, km, lastDays, secsOn, stepsOn, todayKey } from '@/lib/game';
import { useStroll } from '@/lib/store';

const R = 66;
const CIRC = 2 * Math.PI * R;

export default function Activity() {
  const insets = useSafeAreaInsets();
  const { state } = useStroll();
  const t = todayKey();
  const steps = stepsOn(state, t);
  const pct = Math.min(1, steps / state.goal);
  const days = lastDays(7);
  const max = Math.max(state.goal, ...days.map((k) => stepsOn(state, k)));
  const weekTotal = days.reduce((a, k) => a + stepsOn(state, k), 0);
  const hit = days.filter((k) => stepsOn(state, k) >= state.goal).length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.cream }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: TAB_SPACE + insets.bottom, paddingHorizontal: 16, gap: 12 }}>
      <T display style={{ fontSize: 34, lineHeight: 36, marginLeft: 6 }}>
        Your{'\n'}Activity
      </T>

      <View style={styles.hero}>
        <Image source={require('@/assets/images/stroll/rest.jpg')} style={styles.heroImg} accessibilityLabel="The walker resting on a rock with a water bottle" />
        <LinearGradient colors={[C.restCard, 'rgba(198,231,194,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fade} />
        <View style={styles.ring}>
          <Svg width={172} height={172} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={86} cy={86} r={R} fill="none" stroke="#E4F0DA" strokeWidth={16} />
            <Circle cx={86} cy={86} r={R} fill="none" stroke={C.green} strokeWidth={16} strokeLinecap="round" strokeDasharray={`${CIRC}`} strokeDashoffset={CIRC * (1 - pct)} />
          </Svg>
          <StepsIcon size={24} color={C.green} />
          <T display style={{ fontSize: 32, lineHeight: 36 }}>
            {fmt(steps)}
          </T>
          <T style={s.small}>of {fmt(state.goal)} steps</T>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Tile bg={C.orangeBg} ink="#8A4A33" label="Calories" value={fmt(kcal(state, steps))} unit="kcal" />
        <Tile bg={C.blueBg} ink="#2F5C8F" label="Distance" value={km(state, steps).toFixed(1)} unit="km" />
        <Tile bg={C.sunBg} ink={C.sunInk} label="Active" value={String(Math.round(secsOn(state, t) / 60))} unit="min" />
      </View>

      <Card style={{ padding: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T display style={{ fontSize: 19 }}>
            Weekly Steps
          </T>
          <T style={s.small}>{fmt(weekTotal)} steps</T>
        </View>
        <T style={s.small}>Goal reached {hit} of 7 days</T>
        <View style={styles.week}>
          {days.map((k) => {
            const v = stepsOn(state, k);
            const today = k === t;
            return (
              <View key={k} style={styles.col} accessibilityLabel={`${keyToDate(k).toLocaleDateString('en-US', { weekday: 'long' })}: ${fmt(v)} steps`}>
                <View style={[styles.pill, { height: Math.max(8, (v / max) * 104), backgroundColor: v >= state.goal ? C.green : '#BFE6A9' }, today && styles.pillToday]} />
                <View style={[styles.dayTag, today && { backgroundColor: C.lime }]}>
                  <T style={{ fontSize: 11, fontFamily: F.bodyBold, color: today ? C.ink : C.muted }}>{keyToDate(k).toLocaleDateString('en-US', { weekday: 'short' })}</T>
                </View>
              </View>
            );
          })}
        </View>
      </Card>
    </ScrollView>
  );
}

function Tile({ bg, ink, label, value, unit }: { bg: string; ink: string; label: string; value: string; unit: string }) {
  return (
    <View style={[styles.tile, { backgroundColor: bg }]}>
      <T style={{ fontSize: 12, color: ink }}>{label}</T>
      <T display style={{ fontSize: 26, lineHeight: 30 }}>
        {value}
      </T>
      <T style={{ fontSize: 12, color: ink }}>{unit}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 240, borderRadius: 28, backgroundColor: C.restCard, overflow: 'hidden' },
  heroImg: { position: 'absolute', right: 0, top: 0, width: 240, height: 240 },
  fade: { position: 'absolute', right: 160, top: 0, bottom: 0, width: 80 },
  ring: { position: 'absolute', left: 14, top: 34, width: 172, height: 172, borderRadius: 86, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
  week: { height: 140, marginTop: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  pill: { width: 22, borderRadius: 99 },
  pillToday: { borderWidth: 3, borderColor: '#D9F2C4' },
  dayTag: { borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
});
