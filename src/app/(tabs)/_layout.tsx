import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import { ComponentProps } from 'react';
import { ColorValue } from 'react-native';
import { colors, fonts } from '../../lib/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const icon = (name: IconName, activeName: IconName = name) =>
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <MaterialCommunityIcons name={focused ? activeName : name} size={24} color={typeof color === 'string' ? color : undefined} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          height: 68,
          paddingTop: 8,
          boxShadow: '0px -4px 18px rgba(91, 42, 16, 0.06)',
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.medium, marginBottom: 8 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('home-variant-outline', 'home-variant') }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus', tabBarIcon: icon('timer-sand') }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tasks', tabBarIcon: icon('puzzle-outline', 'puzzle') }} />
      <Tabs.Screen name="reflect" options={{ title: 'Reflect', tabBarIcon: icon('notebook-edit-outline', 'notebook-edit') }} />
      <Tabs.Screen name="progress" options={{ title: 'Insights', tabBarIcon: icon('chart-bar') }} />
    </Tabs>
  );
}
