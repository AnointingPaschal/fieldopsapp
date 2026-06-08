import { Tabs } from 'expo-router';
import { View, Text } from 'react-native';
import { LayoutDashboard, ClipboardList, Users, Navigation, Package } from 'lucide-react-native';
import { C } from '@/constants/colours';

function TabIcon({ icon: Icon, label, focused }: { icon: any; label: string; focused: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 2, paddingTop: 6 }}>
      <Icon size={22} color={focused ? C.sky : C.text.muted} strokeWidth={focused ? 2.5 : 1.8} />
      <Text style={{ fontSize: 10, fontFamily: focused ? 'Inter_700Bold' : 'Inter_400Regular', color: focused ? C.sky : C.text.muted }}>{label}</Text>
    </View>
  );
}

export default function SupervisorLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { height: 68, borderTopColor: C.line, backgroundColor: 'white', elevation: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: -2 }, shadowRadius: 8 },
      tabBarShowLabel: false,
    }}>
      <Tabs.Screen name="dashboard" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={LayoutDashboard} label="Home" focused={focused} /> }} />
      <Tabs.Screen name="tasks/index" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={ClipboardList} label="Tasks" focused={focused} /> }} />
      <Tabs.Screen name="workers" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Users} label="Workers" focused={focused} /> }} />
      <Tabs.Screen name="live-map" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Navigation} label="Live Map" focused={focused} /> }} />
      <Tabs.Screen name="inventory" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Package} label="Inventory" focused={focused} /> }} />
      {/* Hidden from tabs but accessible as stack */}
      <Tabs.Screen name="tasks/[id]" options={{ href: null }} />
      <Tabs.Screen name="tasks/create" options={{ href: null }} />
      <Tabs.Screen name="contractors" options={{ href: null }} />
      <Tabs.Screen name="schedule" options={{ href: null }} />
      <Tabs.Screen name="history" options={{ href: null }} />
      <Tabs.Screen name="discrepancies" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
