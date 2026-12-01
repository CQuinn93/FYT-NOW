import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import { type ColorValue } from 'react-native';
import { FONT } from '@/components/Text';
import { C, type IconName } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useHealthSync } from '@/lib/useHealth';

function icon(on: IconName, off: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? on : off} size={22} color={color as string} />;
  };
}

export default function TabsLayout() {
  const { profile } = useStore();
  useHealthSync();
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: FONT, fontWeight: '700', fontSize: 18 },
        tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.border },
        tabBarLabelStyle: { fontFamily: FONT, fontWeight: '600', fontSize: 11 },
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.faint,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: icon('today', 'today-outline') }} />
      <Tabs.Screen name="train" options={{ title: 'Plan', tabBarIcon: icon('footsteps', 'footsteps-outline') }} />
      <Tabs.Screen name="fuel" options={{ title: 'Fuel', tabBarIcon: icon('nutrition', 'nutrition-outline') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
