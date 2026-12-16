import { Camera, GeoJSONSource, Layer, Map as MapLibreMap, type StyleSpecification } from '@maplibre/maplibre-react-native';
import { useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { C } from '@/constants/theme';
import mapStyle from '@/constants/map-style.json';

import { RouteMap } from './route-map';

/**
 * A real street map (MapLibre with OpenFreeMap's free vector tiles, recoloured in Stroll's palette)
 * with a recorded route drawn on it. Falls back to the drawn RouteMap when there is no route yet or
 * the map can't load (no internet). `follow` keeps the camera on the newest point, for live workouts.
 */
const STYLE = mapStyle as unknown as StyleSpecification;

type Props = {
  route: [number, number][]; // [lat, lon] points, oldest first
  height: number;
  color?: string;
  radius?: number;
  follow?: boolean;
  interactive?: boolean;
  label?: string;
  /** Puts the OpenStreetMap credit this far from the top instead of at the bottom (when something covers the bottom). */
  creditTop?: number;
  style?: StyleProp<ViewStyle>;
};

export function RealMap({ route, height, color = C.purple, radius = 22, follow = false, interactive = false, label, creditTop, style }: Props) {
  const [failed, setFailed] = useState(false);
  const enough = follow ? route.length >= 1 : route.length >= 2;
  if (!enough || failed) return <RouteMap route={route} height={height} color={color} radius={radius} label={label} style={style} />;

  const coords = route.map(([lat, lon]) => [lon, lat] as [number, number]);
  const last = coords[coords.length - 1];
  const lons = coords.map((p) => p[0]);
  const lats = coords.map((p) => p[1]);
  const bounds: [number, number, number, number] = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
  // A route a few metres long would zoom in absurdly far: show a street-level view around it instead.
  const tiny = Math.max(bounds[2] - bounds[0], bounds[3] - bounds[1]) < 0.0008;
  const pad = Math.round(Math.min(48, height * 0.16));

  const line: GeoJSON.Feature = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords.length > 1 ? coords : [last, last] } };
  const ends: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      ...(coords.length > 1 ? [{ type: 'Feature' as const, properties: { kind: 'start' }, geometry: { type: 'Point' as const, coordinates: coords[0] } }] : []),
      { type: 'Feature', properties: { kind: 'end' }, geometry: { type: 'Point', coordinates: last } },
    ],
  };

  return (
    <View style={[{ height, borderRadius: radius, overflow: 'hidden', backgroundColor: C.mapBg }, style]}>
      <MapLibreMap
        style={{ flex: 1 }}
        mapStyle={STYLE}
        logo={false}
        compass={false}
        attribution
        attributionPosition={creditTop != null ? { top: creditTop, right: 8 } : { bottom: 6, right: 8 }}
        dragPan={interactive}
        touchZoom={interactive}
        touchRotate={false}
        touchPitch={false}
        onDidFailLoadingMap={() => setFailed(true)}>
        {follow ? (
          <Camera center={last} zoom={16} duration={900} easing="ease" />
        ) : tiny ? (
          <Camera initialViewState={{ center: last, zoom: 16 }} />
        ) : (
          <Camera initialViewState={{ bounds, padding: { top: pad, right: pad, bottom: pad, left: pad } }} />
        )}
        <GeoJSONSource id="route" data={line}>
          <Layer id="route-casing" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': C.white, 'line-width': 9 }} />
          <Layer id="route-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': color, 'line-width': 5 }} />
        </GeoJSONSource>
        <GeoJSONSource id="route-ends" data={ends}>
          <Layer
            id="route-ends"
            type="circle"
            paint={{
              'circle-radius': ['match', ['get', 'kind'], 'start', 6, 8],
              'circle-color': ['match', ['get', 'kind'], 'start', C.white, C.lime],
              'circle-stroke-color': ['match', ['get', 'kind'], 'start', color, C.ink],
              'circle-stroke-width': 3,
            }}
          />
        </GeoJSONSource>
      </MapLibreMap>
    </View>
  );
}
