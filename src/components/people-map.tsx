import { Camera, GeoJSONSource, Layer, Map as MapLibreMap, Marker, type StyleSpecification } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { T } from '@/components/ui';
import mapStyle from '@/constants/map-style.json';
import { C, R, TYPE } from '@/constants/theme';
import type { LatLon } from '@/lib/social';

import { bboxOf, type MapArea, type MapPerson } from './people-map-shared';

export type { MapArea, MapPerson } from './people-map-shared';

const STYLE = mapStyle as unknown as StyleSpecification;

/**
 * The People map: friends' or group members' live dots and trails, anonymous busy areas, and you.
 * The camera fits everything once when the set of people or areas changes, then leaves the view
 * alone so you can pan and zoom while positions update.
 */
export function PeopleMap({
  people = [],
  areas = [],
  me,
  onPerson,
  onArea,
  creditTop,
  fitPadding = { top: 150, right: 50, bottom: 240, left: 50 },
  style,
}: {
  people?: MapPerson[];
  areas?: MapArea[];
  me?: LatLon | null;
  onPerson?: (id: string) => void;
  onArea?: (id: string) => void;
  creditTop?: number;
  /** Room to leave around everything when fitting, so nothing sits under the screen's panels. */
  fitPadding?: { top: number; right: number; bottom: number; left: number };
  style?: StyleProp<ViewStyle>;
}) {
  const fitKey = [...people.map((p) => p.id), ...areas.map((a) => a.id), me ? 'me' : ''].sort().join(',');
  const view = useMemo(() => {
    const pts: LatLon[] = [...people.map((p) => p.pos), ...people.flatMap((p) => p.trail), ...areas.map((a) => a.pos), ...(me ? [me] : [])];
    return bboxOf(pts);
    // Re-fit only when who is on the map changes, not on every position update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const trails: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: people
      .filter((p) => p.trail.length > 1)
      .map((p) => ({ type: 'Feature', properties: { color: p.color }, geometry: { type: 'LineString', coordinates: p.trail.map(([la, lo]) => [lo, la]) } })),
  };
  const glow: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: areas.map((a) => ({ type: 'Feature', properties: { total: a.total }, geometry: { type: 'Point', coordinates: [a.pos[1], a.pos[0]] } })),
  };
  const mine: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: me ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [me[1], me[0]] } }] : [] };

  return (
    <View style={[{ flex: 1, backgroundColor: C.mapBg }, style]}>
      <MapLibreMap
        style={{ flex: 1 }}
        mapStyle={STYLE}
        logo={false}
        compass={false}
        attributionPosition={creditTop != null ? { top: creditTop, right: 8 } : { bottom: 6, right: 8 }}
        touchRotate={false}
        touchPitch={false}>
        {view.bounds ? (
          <Camera key={fitKey} initialViewState={{ bounds: view.bounds, padding: fitPadding }} maxZoom={16} />
        ) : (
          <Camera key={fitKey} initialViewState={{ center: view.center, zoom: 14 }} />
        )}
        <GeoJSONSource id="areas" data={glow}>
          <Layer
            id="area-glow"
            type="circle"
            paint={{ 'circle-color': C.purple, 'circle-opacity': 0.32, 'circle-blur': 0.85, 'circle-radius': ['interpolate', ['linear'], ['get', 'total'], 3, 46, 25, 110] }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="trails" data={trails}>
          <Layer id="trail-casing" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': C.white, 'line-width': 9, 'line-opacity': 0.75 }} />
          <Layer id="trail-line" type="line" layout={{ 'line-cap': 'round', 'line-join': 'round' }} paint={{ 'line-color': ['get', 'color'], 'line-width': 5 }} />
        </GeoJSONSource>
        <GeoJSONSource id="me" data={mine}>
          <Layer id="me-halo" type="circle" paint={{ 'circle-color': C.purple, 'circle-opacity': 0.16, 'circle-radius': 24 }} />
          <Layer id="me-dot" type="circle" paint={{ 'circle-color': C.purple, 'circle-radius': 8, 'circle-stroke-color': C.white, 'circle-stroke-width': 4 }} />
        </GeoJSONSource>
        {people.map((p) => (
          <Marker key={p.id} id={`p-${p.id}`} lngLat={[p.pos[1], p.pos[0]]} anchor="center" onPress={() => onPerson?.(p.id)}>
            <View style={{ alignItems: 'center' }}>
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
            </View>
          </Marker>
        ))}
        {areas.map((a) => (
          <Marker key={a.id} id={`a-${a.id}`} lngLat={[a.pos[1], a.pos[0]]} anchor="center" onPress={() => onArea?.(a.id)}>
            <View style={styles.areaLabel}>
              <T w="heavy" style={{ fontSize: TYPE.body }}>
                {a.label}
              </T>
              <T style={{ fontSize: TYPE.label, color: C.muted }}>{a.sub}</T>
            </View>
          </Marker>
        ))}
      </MapLibreMap>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 40, height: 40, borderRadius: R.pill, borderWidth: 3, borderColor: C.white, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  label: { marginTop: 4, backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: R.pill, paddingHorizontal: 9, paddingVertical: 4 },
  areaLabel: { backgroundColor: 'rgba(255,255,255,0.86)', borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.white },
});
