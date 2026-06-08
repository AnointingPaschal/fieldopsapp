import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Zap, Truck, Users, AlertTriangle, Plus, ChevronRight, Package, Calendar, History, Building2, Shield, Bell, Settings } from 'lucide-react-native';
import { fetchTasks, fetchWorkers, fetchCurrentUser } from '@/lib/api';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';
import type { Task, Profile } from '@/types';

const QUICK = [
  { label: 'New Task',    sub: 'Create assignment',  href: '/(supervisor)/tasks/create', icon: Plus,      color: C.navy  },
  { label: 'Contractors', sub: 'View & manage',      href: '/(supervisor)/contractors',  icon: Building2, color: '#7C3AED' },
  { label: 'Schedule',   sub: 'Worker availability', href: '/(supervisor)/schedule',     icon: Calendar,  color: C.sky   },
  { label: 'History',    sub: 'Past tasks',          href: '/(supervisor)/history',      icon: History,   color: C.pass  },
];

export default function SupervisorDashboard() {
  const insets = useSafeAreaInsets();
  const [tasks,    setTasks]    = useState<Task[]>([]);
  const [workers,  setWorkers]  = useState<Profile[]>([]);
  const [user,     setUser]     = useState<Profile | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [refresh,  setRefresh]  = useState(false);

  const load = useCallback(async () => {
    const [t, w, u] = await Promise.all([fetchTasks(), fetchWorkers(), fetchCurrentUser()]);
    setTasks(t); setWorkers(w); setUser(u); setLoading(false); setRefresh(false);
  }, []);

  useEffect(() => { load(); }, []);

  const active    = tasks.filter(t => !['Completed','Cancelled'].includes(t.status));
  const completed = tasks.filter(t => t.status === 'Completed');
  const avail     = workers.filter(w => w.available);
  const recent    = tasks.slice(0, 6);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: insets.top + 10, paddingBottom: 20, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={18} color="white" />
            </View>
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'Inter_400Regular' }}>Good day,</Text>
              <Text style={{ color: 'white', fontSize: 15, fontFamily: 'Inter_700Bold' }}>{user?.name?.split(' ')[0] || 'Supervisor'}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => router.push('/(supervisor)/settings')} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <Settings size={16} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={16} color="rgba(255,255,255,0.7)" />
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            { l: 'Active Tasks', v: active.length,    icon: Zap,  c: '#60A5FA' },
            { l: 'Completed',    v: completed.length, icon: Truck,c: '#34D399' },
            { l: 'Workers On',   v: avail.length,     icon: Users,c: '#A78BFA' },
          ].map(({ l, v, icon: Icon, c }) => (
            <View key={l} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12, alignItems: 'center' }}>
              <Icon size={18} color={c} style={{ marginBottom: 4 }} />
              <Text style={{ color: 'white', fontSize: 22, fontFamily: 'Inter_900Black', lineHeight: 24 }}>{loading ? '—' : v}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 10, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: 2 }}>{l}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>

        {/* Quick actions */}
        <View>
          <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 }}>Quick Actions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {QUICK.map(({ label, sub, href, icon: Icon, color }) => (
              <TouchableOpacity key={label} onPress={() => router.push(href as any)} activeOpacity={0.8}
                style={{ width: '47%', backgroundColor: 'white', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line }}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: color + '18', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                  <Icon size={18} color={color} />
                </View>
                <Text style={{ fontSize: 13, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{label}</Text>
                <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{sub}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Recent tasks */}
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8 }}>Recent Tasks</Text>
            <TouchableOpacity onPress={() => router.push('/(supervisor)/tasks/index')}>
              <Text style={{ fontSize: 12, color: C.sky, fontFamily: 'Inter_600SemiBold' }}>View all</Text>
            </TouchableOpacity>
          </View>

          <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
            {loading ? (
              [1,2,3].map(i => <View key={i} style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: C.line }}><Skeleton style={{ height: 16, width: '60%', marginBottom: 6 }} /><Skeleton style={{ height: 12, width: '40%' }} /></View>)
            ) : recent.length === 0 ? (
              <View style={{ padding: 32, alignItems: 'center' }}>
                <Text style={{ color: C.text.muted, fontSize: 13 }}>No tasks yet</Text>
              </View>
            ) : recent.map((task, i) => {
              const tm = (C.type as any)[task.type] || C.type.Delivery;
              return (
                <TouchableOpacity key={task.id} onPress={() => router.push(`/(supervisor)/tasks/${task.id}` as any)}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: i < recent.length - 1 ? 1 : 0, borderBottomColor: C.line, gap: 12 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: tm.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Zap size={16} color={tm.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{task.contractor?.name || 'No contractor'}</Text>
                    <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{task.type} · {new Date(task.created_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}</Text>
                  </View>
                  <StatusBadge status={task.status} />
                  <ChevronRight size={14} color={C.text.muted} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
