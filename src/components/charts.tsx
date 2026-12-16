import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, R } from '@/constants/theme';

/** Smooth wave through values (Today Stats steps card, heart-rate chart). */
export function Wave({ values, height, color, fill, dot = false }: { values: number[]; height: number; color: string; fill?: string; dot?: boolean }) {
  const [w, setW] = useState(0);
  const vals = values.length > 1 ? values : [0, ...(values.length ? values : [0])];
  const max = Math.max(...vals, 1);
  const min = Math.min(...vals, 0);
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, height - 4 - ((v - min) / (max - min || 1)) * (height - 10)] as const);
  let d = '';
  pts.forEach(([x, y], i) => {
    if (!i) d = `M${x} ${y}`;
    else {
      const [px, py] = pts[i - 1];
      const cx = (px + x) / 2;
      d += ` C${cx} ${py} ${cx} ${y} ${x} ${y}`;
    }
  });
  const peak = pts.reduce((a, p) => (p[1] < a[1] ? p : a), pts[0]);
  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Svg width={w} height={height}>
          {fill ? <Path d={`${d} L${w} ${height} L0 ${height}Z`} fill={fill} /> : null}
          <Path d={d} stroke={color} strokeWidth={2.5} fill="none" />
          {dot ? <Circle cx={peak[0]} cy={peak[1]} r={5} fill={color} stroke={C.white} strokeWidth={2} /> : null}
        </Svg>
      ) : null}
    </View>
  );
}

/** Thin rounded bars (Today Stats calories card). */
export function Sticks({ values, height, color }: { values: number[]; height: number; color: string }) {
  const max = Math.max(...values, 1);
  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      {values.map((v, i) => (
        <View key={i} style={{ width: 4, borderRadius: R.xs, backgroundColor: color, height: Math.max(4, (v / max) * height) }} />
      ))}
    </View>
  );
}
