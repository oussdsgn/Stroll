import type { StyleProp, ViewStyle } from 'react-native';

import { RouteMap } from './route-map';

/** MapLibre's React Native views don't run on the web, so the web build shows the drawn route map. */
export function RealMap({ route, height, color, radius, label, style }: { route: [number, number][]; height: number; color?: string; radius?: number; follow?: boolean; interactive?: boolean; label?: string; creditTop?: number; style?: StyleProp<ViewStyle> }) {
  return <RouteMap route={route} height={height} color={color} radius={radius} label={label} style={style} />;
}
