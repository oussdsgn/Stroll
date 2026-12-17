import { Redirect, router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/press';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/glass';
import { ChartIcon, HomeIcon, PeopleIcon, PlusIcon, TrophyIcon, UserIcon, WalkIcon } from '@/components/icons';
import { C, G, R, shadow } from '@/constants/theme';
import { useStroll } from '@/lib/store';

const ICONS = { index: HomeIcon, activity: ChartIcon, people: PeopleIcon, quests: TrophyIcon, profile: UserIcon } as const;
const LABELS = { index: 'Home', activity: 'Activity', people: 'People', quests: 'Quests', profile: 'Profile' } as const;

/** Floating glass capsule: four tabs with a lime "start a workout" button in the middle. */
function PillBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { live } = useStroll();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <Glass radius={R.pill} style={styles.bar}>
        {state.routes.map((route, i) => {
          const name = route.name as keyof typeof ICONS;
          const Icon = ICONS[name];
          if (!Icon) return null;
          const focused = state.index === i;
          return (
            <Fragment key={route.key}>
              {i === 2 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={live ? 'Back to your workout' : 'Start an activity'}
                  onPress={() => router.push(live ? '/live' : '/start')}
                  style={({ pressed }) => [pressed && { transform: [{ scale: 0.94 }] }]}>
                  <Glass tone={live ? 'purple' : 'lime'} radius={R.lg} interactive style={styles.start}>
                    {live ? <WalkIcon size={24} color={C.white} /> : <PlusIcon size={26} color={C.ink} />}
                  </Glass>
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="tab"
                accessibilityLabel={LABELS[name]}
                accessibilityState={{ selected: focused }}
                onPress={() => {
                  const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !e.defaultPrevented) navigateToTab(route.key);
                }}
                style={[styles.tab, focused && styles.tabOn]}>
                <Icon color={focused ? C.purpleDeep : '#2E2E48'} />
              </Pressable>
            </Fragment>
          );
        })}
      </Glass>
    </View>
  );
}

export default function TabsLayout() {
  const { state } = useStroll();
  if (!state.onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(p) => <PillBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.haze } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="people" />
      <Tabs.Screen name="quests" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18 },
  bar: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 6, ...shadow },
  tab: { width: 50, height: 50, borderRadius: R.pill, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: G.frostHi, borderWidth: 1, borderColor: C.white },
  start: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
});
