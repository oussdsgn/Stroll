import { Redirect, router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChartIcon, HomeIcon, TrophyIcon, UserIcon, WalkIcon } from '@/components/icons';
import { C } from '@/constants/theme';
import { useStroll } from '@/lib/store';

const ICONS = { index: HomeIcon, activity: ChartIcon, quests: TrophyIcon, profile: UserIcon } as const;
const LABELS = { index: 'Home', activity: 'Activity', quests: 'Quests', profile: 'Profile' } as const;

/** Dark floating pill: four tabs with a purple "start an activity" button in the middle. */
function PillBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { live } = useStroll();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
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
                  style={({ pressed }) => [styles.start, live && { backgroundColor: C.lime }, pressed && { transform: [{ scale: 0.94 }] }]}>
                  <WalkIcon size={24} color={live ? C.ink : '#fff'} />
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
                <Icon color={focused ? C.ink : C.mutedOnDark} />
              </Pressable>
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { state } = useStroll();
  if (!state.onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(p) => <PillBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.page } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="quests" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20 },
  bar: {
    height: 68,
    borderRadius: 99,
    backgroundColor: C.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    shadowColor: C.ink,
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  tab: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.lime },
  start: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.purple, borderWidth: 4, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
});
