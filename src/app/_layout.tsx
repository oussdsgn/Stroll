import '@/lib/gps'; // defines the background route task at startup
import '@/lib/reminders';

import {
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { C } from '@/constants/theme';
import { SocialProvider } from '@/lib/social-context';
import { StrollProvider, useStroll } from '@/lib/store';

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { ready } = useStroll();
  const [fontsLoaded] = useFonts({ PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync();
  }, [ready, fontsLoaded]);
  if (!ready || !fontsLoaded) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.page } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
      <Stack.Screen name="start" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      <Stack.Screen name="live" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', gestureEnabled: false }} />
      <Stack.Screen name="summary" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="route" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      <Stack.Screen name="challenge" />
      <Stack.Screen name="workout" />
      <Stack.Screen name="plan" options={{ presentation: 'modal' }} />
      <Stack.Screen name="people/sign-in" options={{ presentation: 'modal' }} />
      <Stack.Screen name="people/group/new" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StrollProvider>
        <SocialProvider>
          <StatusBar style="dark" />
          <Navigator />
        </SocialProvider>
      </StrollProvider>
    </GestureHandlerRootView>
  );
}
