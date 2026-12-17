import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from '@/components/press';
import Svg, { Path, Rect } from 'react-native-svg';

import { T } from '@/components/ui';
import { C, R, TYPE } from '@/constants/theme';
import type { LatLon } from '@/lib/social';

import { bboxOf, type MapArea, type MapPerson } from './people-map-shared';

export type { MapArea, MapPerson } from './people-map-shared';

/**
 * Web stand-in for the People map (MapLibre's views don't run on the web): the same people, trails
 * and areas placed on a drawn park background, so the screens can be previewed in a browser.
 */
export function PeopleMap({ people = [], areas = [], me, onPerson, onArea, style }: { people?: MapPerson[]; areas?: MapArea[]; me?: LatLon | null; onPerson?: (id: string) => void; onArea?: (id: string) => void; creditTop?: number; fitPadding?: { top: number; right: number; bottom: number; left: number }; style?: StyleProp<ViewStyle> }) {
  const all: LatLon[] = [...people.map((p) => p.pos), ...people.flatMap((p) => p.trail), ...areas.map((a) => a.pos), ...(me ? [me] : [])];
  const { bounds } = bboxOf(all);
  const W = 390;
  const H = 844;
  const pad = { l: 50, r: 50, t: 170, b: 260 };
  const at = ([la, lo]: LatLon) => {
    if (!bounds) return { x: W / 2, y: H / 2 };
    const [w, s, e, n] = bounds;
    return { x: pad.l + ((lo - w) / (e - w || 1)) * (W - pad.l - pad.r), y: pad.t + ((n - la) / (n - s || 1)) * (H - pad.t - pad.b) };
  };
  return (
    <View style={[{ flex: 1, backgroundColor: C.mapBg, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Rect x={0} y={0} width={W} height={H} fill="#F4F2FB" />
        <Rect x={20} y={180} width={350} height={420} rx={40} fill="#D8F0A6" />
        <Path d="M10 430 C120 380 240 470 380 400 L380 470 C240 540 120 450 10 500 Z" fill="#BFE3F6" />
        <Path d="M-10 150 L400 130 M-10 640 L400 620 M150 -10 L170 860" stroke="#fff" strokeWidth={10} fill="none" />
        {areas.map((a) => {
          const p = at(a.pos);
          return <Rect key={a.id} x={p.x - 70} y={p.y - 60} width={140} height={120} rx={60} fill={C.purple} opacity={0.18} />;
        })}
        {people.map((p) => (p.trail.length > 1 ? <Path key={p.id} d={p.trail.map((pt, i) => `${i ? 'L' : 'M'}${at(pt).x} ${at(pt).y}`).join(' ')} stroke={p.color} strokeWidth={5} fill="none" strokeLinecap="round" /> : null))}
      </Svg>
      {me ? <View style={[styles.me, { left: at(me).x - 9, top: at(me).y - 9 }]} /> : null}
      {areas.map((a) => (
        <Pressable key={a.id} accessibilityRole="button" onPress={() => onArea?.(a.id)} style={[styles.areaLabel, { left: at(a.pos).x - 70, top: at(a.pos).y - 24 }]}>
          <T w="heavy" style={{ fontSize: TYPE.body }}>
            {a.label}
          </T>
          <T style={{ fontSize: TYPE.label, color: C.muted }}>{a.sub}</T>
        </Pressable>
      ))}
      {people.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.label ?? p.initial} onPress={() => onPerson?.(p.id)} style={{ position: 'absolute', left: at(p.pos).x - 20, top: at(p.pos).y - 20, alignItems: 'center' }}>
          <View style={[styles.avatar, { backgroundColor: p.color }]}>
            <T w="heavy" style={{ color: p.textColor ?? C.white, fontSize: p.initial.length > 1 ? TYPE.micro : TYPE.body }}>
              {p.initial}
            </T>
          </View>
          {p.label ? (
            <View style={styles.label}>
              <T w="heavy" style={{ fontSize: TYPE.label }}>
                {p.label}
              </T>
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 40, height: 40, borderRadius: R.pill, borderWidth: 3, borderColor: C.white, alignItems: 'center', justifyContent: 'center' },
  label: { marginTop: 4, backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: R.pill, paddingHorizontal: 9, paddingVertical: 4 },
  areaLabel: { position: 'absolute', width: 140, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.86)', borderRadius: R.md, paddingVertical: 8 },
  me: { position: 'absolute', width: 18, height: 18, borderRadius: R.pill, backgroundColor: C.purple, borderWidth: 4, borderColor: C.white },
});
