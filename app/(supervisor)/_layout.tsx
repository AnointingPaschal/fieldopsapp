import React, { useEffect, useState } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, ClipboardList, Users, Navigation, Package, Shield, Bell, Settings } from 'lucide-react-native';
import { fetchCurrentUser } from '@/lib/api';
import type { Profile } from '@/types';

// The Global Header Component
function SupervisorHeader() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<Profile | null>(null);

  useEffect(() => {
    // Fetch the user once for the whole app
    fetchCurrentUser().then(u => setUser(u)).catch(e => console.warn(e));
  }, []);

  return (
    <View style={{ backgroundColor: '#0A192F', paddingTop: insets.top + 10, paddingBottom: 20, paddingHorizontal: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#0ea5e9', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={18} color="white" />
          </View>
          <View>
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Good day,</Text>
            <Text style={{ color: 'white', fontSize: 15, fontWeight: '700' }}>{user?.name?.split(' ')[0] || 'Supervisor'}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => router.push('/(supervisor)/settings')} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
            <Settings size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
          <TouchableOpacity style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={16} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

function TabIcon({ icon: Icon, label, focused }: { icon: any; label: string; focused: boolean }) {
  if (!Icon) return null;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', minWidth: 70, paddingTop: 6, gap: 2 }}>
      <Icon size={22} color={focused ? '#0284c7' : '#64748b'} strokeWidth={focused ? 2.5 : 1.8} />
      <Text 
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ 
          fontSize: 10, 
          fontFamily: focused ? 'Inter_700Bold' : 'Inter_400Regular', 
          color: focused ? '#0284c7' : '#64748b',
          textAlign: 'center',
          width: '100%'
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export default function SupervisorLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: true, // Show the header globally
      header: () => <SupervisorHeader />, // Inject our custom component
      tabBarStyle: { 
        height: 68, 
        borderTopColor: '#e2e8f0', 
        backgroundColor: 'white', 
        elevation: 8, 
        shadowColor: '#000', 
        shadowOpacity: 0.08, 
        shadowOffset: { width: 0, height: -2 }, 
        shadowRadius: 8 
      },
      tabBarShowLabel: false,
    }}>
      <Tabs.Screen name="dashboard" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={LayoutDashboard} label="Home" focused={focused} /> }} />
      <Tabs.Screen name="tasks/index" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={ClipboardList} label="Tasks" focused={focused} /> }} />
      <Tabs.Screen name="workers" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Users} label="Workers" focused={focused} /> }} />
      <Tabs.Screen name="live-map" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Navigation} label="Live Map" focused={focused} /> }} />
      <Tabs.Screen name="inventory" options={{ tabBarIcon: ({ focused }) => <TabIcon icon={Package} label="Inventory" focused={focused} /> }} />
      
      {/* Hidden from tabs but accessible as stack */}
      <Tabs.Screen name="tasks/[id]" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="tasks/create" options={{ href: null, headerShown: false }} />
      <Tabs.Screen name="contractors" options={{ href: null }} />
      <Tabs.Screen name="schedule" options={{ href: null }} />
      <Tabs.Screen name="history" options={{ href: null }} />
      <Tabs.Screen name="discrepancies" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null, headerShown: false }} />
    </Tabs>
  );
}
