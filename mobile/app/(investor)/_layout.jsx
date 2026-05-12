import { Tabs } from 'expo-router'

export default function InvestorTabLayout() {
  return (
    <Tabs screenOptions={{
      tabBarStyle: { backgroundColor: '#1a1d27', borderTopColor: '#2a2d3e' },
      tabBarActiveTintColor: '#4f6ef7',
      tabBarInactiveTintColor: '#8b8fa8',
      headerStyle: { backgroundColor: '#1a1d27' },
      headerTintColor: '#e8eaf6',
    }}>
      <Tabs.Screen name="index" options={{ title: 'Projects', tabBarLabel: 'Projects' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarLabel: 'Profile' }} />
    </Tabs>
  )
}
