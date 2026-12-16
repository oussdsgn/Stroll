import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass, GlassButton } from '@/components/glass';
import { CloseIcon } from '@/components/icons';
import { RealMap } from '@/components/real-map';
import { SportIcon, T } from '@/components/ui';
import { C, R, TYPE } from '@/constants/theme';
import { mmss, sessionTitle, SPORTS } from '@/lib/game';
import { useStroll } from '@/lib/store';

/** A saved workout's route on a full-screen map you can pan and zoom, to check your course afterwards. */
export default function RouteScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useStroll();
  const x = state.sessions.find((s) => s.id === id);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  if (!x) return null;
  const meta = SPORTS[x.sport];

  return (
    <View style={{ flex: 1, backgroundColor: C.mapBg }}>
      <RealMap route={x.route} height={height} color={meta.color} radius={0} interactive creditTop={insets.top + 70} label="This workout has no route." />
      <View style={[styles.top, { top: insets.top + 14 }]} pointerEvents="box-none">
        <GlassButton label="Close the map" onPress={close}>
          <CloseIcon size={18} color={C.ink} />
        </GlassButton>
      </View>
      <Glass radius={R.lg} style={[styles.card, { bottom: insets.bottom + 18 }]}>
        <View style={[styles.dot, { backgroundColor: meta.color }]}>
          <SportIcon sport={x.sport} size={18} />
        </View>
        <View style={{ flex: 1 }}>
          <T w="heavy" style={{ fontSize: TYPE.body }} numberOfLines={1}>
            {sessionTitle(x)}
          </T>
          <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
            {new Date(x.start).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' })}
          </T>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <T w="heavy" style={{ fontSize: TYPE.heading }}>
            {(x.meters / 1000).toFixed(2)} km
          </T>
          <T w="semi" style={{ fontSize: TYPE.label, color: C.muted }}>
            {mmss(x.secs)}
          </T>
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row' },
  card: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  dot: { width: 40, height: 40, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
});
