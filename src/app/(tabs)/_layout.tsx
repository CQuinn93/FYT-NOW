import { Redirect, Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';
import { C } from '@/components/ui';
import { useStore } from '@/lib/store';

const icon = (glyph: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;

export default function TabsLayout() {
  const { profile } = useStore();
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '800' },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border },
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.faint,
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="today" options={{ title: 'Today', tabBarIcon: icon('◉') }} />
      <Tabs.Screen name="train" options={{ title: 'Plan', tabBarIcon: icon('⟿') }} />
      <Tabs.Screen name="fuel" options={{ title: 'Fuel', tabBarIcon: icon('◐') }} />
      <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: icon('☰') }} />
    </Tabs>
  );
}
