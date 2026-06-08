import { Tabs } from 'expo-router';
import { View, Text } from 'react-native';
import { Home, ClipboardList, Clock } from 'lucide-react-native';
import { C } from '@/constants/colours';

function TabIcon({ icon: Icon, label, focused }: { icon: any; label: string; focused: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 2, paddingTop: 6 }}>
      <Icon size={22} color={focused ? C.sky : C.text.muted} strokeWidth={focused ? 2.5 : 1.8} />
      <Text style={{ fontSize: 10, fontFamily: focused ? 'Inter_700Bold' : 'Inter_400Regular', color: focused ? C.sky : C.text.muted }}>{label}</Text>
    </View>
  );
}

export default function WorkerLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { height: 68, borderTopColor: C.line, backgroundColor: 'white', elevation: 8, shadowColor: '#000', shadowOpacity: 0.08, shadowOffset: { width: 0, height: -2 }, shadowRadius: 8 },
      tabBarShowLabel: false,
    }}>
      <Tabs.Screen name="dashboard" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Home} label="Home" focused={focused} /> }} />
      <Tabs.Screen name="tasks/index" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={ClipboardList} label="Tasks" focused={focused} /> }} />
      <Tabs.Screen name="timesheet" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Clock} label="Timesheet" focused={focused} /> }} />
      <Tabs.Screen name="tasks/[id]" options={{ href: null }} />
    </Tabs>
  );
}
