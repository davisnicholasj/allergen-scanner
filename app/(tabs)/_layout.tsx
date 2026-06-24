import { Tabs } from 'expo-router';
import { Text } from 'react-native';

function TabIcon({ emoji }: { emoji: string }) {
  return <Text style={{ fontSize: 22 }}>{emoji}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2E7D32',
        tabBarInactiveTintColor: '#aaa',
        tabBarStyle: { paddingBottom: 4 },
        headerStyle: { backgroundColor: '#f8f8f8' },
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Scan',
          tabBarIcon: ({ focused }) => <TabIcon emoji={focused ? '📷' : '📸'} />,
        }}
      />
      <Tabs.Screen
        name="allergens"
        options={{
          title: 'Allergens',
          tabBarIcon: ({ focused }) => <TabIcon emoji={focused ? '⚠️' : '🔶'} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon emoji={focused ? '👤' : '🧑'} />,
        }}
      />
    </Tabs>
  );
}
