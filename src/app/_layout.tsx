import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { Inter_900Black } from '@expo-google-fonts/inter/900Black';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoadingScreen } from '@/components/LoadingScreen';
import { FONT } from '@/components/Text';
import { C } from '@/components/ui';
import { useNotificationSync, useNotificationTaps } from '@/lib/notifications';
import { StoreProvider, useStore } from '@/lib/store';

// Keep the native splash up until our own loading screen has rendered on top.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 250, fade: true });

const FIRST_VISIT_MS = 3000;
const RETURNING_MS = 1200;

function NotificationTaps() {
  useNotificationTaps();
  return null;
}

function Root() {
  const { ready, profile } = useStore();
  useNotificationSync();
  const [interLoaded, interError] = useFonts([
    {
      fontFamily: FONT,
      fontDefinitions: [
        { path: Inter_400Regular, weight: 400 },
        { path: Inter_500Medium, weight: 500 },
        { path: Inter_600SemiBold, weight: 600 },
        { path: Inter_700Bold, weight: 700 },
        { path: Inter_800ExtraBold, weight: 800 },
        { path: Inter_900Black, weight: 900 },
      ],
    },
  ]);
  const [iconsLoaded, iconsError] = useFonts(Ionicons.font);
  const appReady = ready && (interLoaded || !!interError) && (iconsLoaded || !!iconsError);

  const [showLoader, setShowLoader] = useState(true);
  const hideLoader = useCallback(() => setShowLoader(false), []);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {appReady && (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.bg },
            headerTintColor: C.text,
            headerTitleStyle: { fontFamily: FONT, fontWeight: '600' },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: C.bg },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="workout/[id]" options={{ title: 'Session', presentation: 'modal', animation: 'default' }} />
          <Stack.Screen name="meal-builder" options={{ title: 'Describe a meal', presentation: 'modal', animation: 'default' }} />
          <Stack.Screen name="check-in" options={{ title: 'Check-in', presentation: 'modal', animation: 'default' }} />
          <Stack.Screen name="my-workouts" options={{ title: 'My workouts', animation: 'default' }} />
          <Stack.Screen name="workout-builder" options={{ title: 'Workout', presentation: 'modal', animation: 'default' }} />
        </Stack>
      )}
      {appReady && <NotificationTaps />}
      {showLoader && <LoadingScreen ready={appReady} minDuration={profile ? RETURNING_MS : FIRST_VISIT_MS} onFinish={hideLoader} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Root />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
