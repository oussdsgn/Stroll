import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { C, TYPE } from '@/constants/theme';

import { T } from './ui';

/**
 * Draws a recorded GPS route, scaled to fit, over a soft illustrated park-map background.
 * It is a drawing of the route's shape, not a street map, so it needs no map service or key.
 */
export function RouteMap({ route, height, width, color = C.purple, radius = 22, style, label }: { route: [number, number][]; height: number; width?: number; color?: string; radius?: number; style?: StyleProp<ViewStyle>; label?: string }) {
  const [measured, setW] = useState(0);
  const w = width ?? measured;
  const pad = Math.min(26, height * 0.18);
  const thin = height < 100;
  let d = '';
  let startPt: [number, number] | null = null;
  let endPt: [number, number] | null = null;
  if (w && route.length > 1) {
    const lats = route.map((p) => p[0]);
    const lons = route.map((p) => p[1]);
    const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const kx = Math.cos((midLat * Math.PI) / 180); // keep the shape true: shrink longitude by latitude
    const xs = lons.map((x) => x * kx);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...lats);
    const maxY = Math.max(...lats);
    const span = Math.max(maxX - minX, maxY - minY, 1e-5);
    const scale = Math.min((w - pad * 2) / Math.max(maxX - minX, span * 0.2), (height - pad * 2) / Math.max(maxY - minY, span * 0.2));
    const ox = (w - (maxX - minX) * scale) / 2;
    const oy = (height - (maxY - minY) * scale) / 2;
    const pts = route.map(([lat], i) => [ox + (xs[i] - minX) * scale, oy + (maxY - lat) * scale] as [number, number]);
    d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    startPt = pts[0];
    endPt = pts[pts.length - 1];
  }
  return (
    <View onLayout={width ? undefined : (e) => setW(e.nativeEvent.layout.width)} style={[{ height, width, borderRadius: radius, overflow: 'hidden', backgroundColor: C.mapBg }, style]}>
      {w ? (
        <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
          <Rect x={w * 0.55} y={-10} width={w * 0.35} height={height * 0.42} rx={18} fill={C.mapPark} />
          <Rect x={w * 0.05} y={height * 0.55} width={w * 0.26} height={height * 0.35} rx={16} fill={C.mapPark} />
          <Rect x={w * 0.68} y={height * 0.58} width={w * 0.14} height={height * 0.18} rx={8} fill={C.lavender2} />
          <Path d={`M-10 ${height * 0.33} L${w + 10} ${height * 0.25} M${w * 0.36} -10 L${w * 0.43} ${height + 10} M-10 ${height * 0.8} L${w + 10} ${height * 0.72} M${w * 0.84} -10 L${w * 0.79} ${height + 10}`} stroke={C.white} strokeWidth={thin ? 5 : 10} strokeLinecap="round" fill="none" />
          {d ? <Path d={d} stroke={color} strokeWidth={thin ? 3.5 : 5} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
          {startPt ? <Circle cx={startPt[0]} cy={startPt[1]} r={thin ? 4 : 7} fill={C.white} stroke={color} strokeWidth={thin ? 2.5 : 4} /> : null}
          {endPt ? <Circle cx={endPt[0]} cy={endPt[1]} r={thin ? 5 : 8} fill={C.lime} stroke={C.ink} strokeWidth={thin ? 2 : 3} /> : null}
        </Svg>
      ) : null}
      {!d && label ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 16 }]}>
          <T style={{ fontSize: TYPE.body, color: C.muted, textAlign: 'center' }}>{label}</T>
        </View>
      ) : null}
    </View>
  );
}
