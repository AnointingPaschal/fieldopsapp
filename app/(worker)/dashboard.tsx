import { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Clock, MapPin, Navigation, Package, RefreshCw, Wrench, Trash2, CheckCircle, AlertCircle, Zap, ChevronRight } from 'lucide-react-native';
import { fetchCurrentUser, fetchWorkerTasks, fetchTodayEntry, clockIn, clockOut, updateWorkerLocation, saveLocationPoint } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';
import type { Task, Profile } from '@/types';

const TASK_ICONS: Record<string, any> = { Delivery: Package, 'Pick Up': RefreshCw, 'Set Up': Wrench, 'Tear Down': Trash2 };

export default function WorkerDashboard() {
  const insets = useSafeAreaInsets();
  const [user,       setUser]       = useState<Profile | null>(null);
  const [tasks,      setTasks]      = useState<Task[]>([]);
  const [entry,      setEntry]      = useState<any>(null);
  const [loading,    setLoading]    = useState(true);
  const [refresh,    setRefresh]    = useState(false);
  const [clocking,   setClocking]   = useState(false);
  const [gpsStatus,  setGpsStatus]  = useState<'on'|'off'|'requesting'>('off');
  const locationSub  = useRef<Location.LocationSubscription | null>(null);
  const userRef      = useRef<Profile | null>(null);
  const activeRef    = useRef<Task | null>(null);

  const load = useCallback(async () => {
    const u = await fetchCurrentUser();
    if (!u) { setLoading(false); return; }
    setUser(u); userRef.current = u;
    const [t, e] = await Promise.all([fetchWorkerTasks(u.id), fetchTodayEntry(u.id)]);
    setTasks(t); setEntry(e);
    const active = t.find(tk => ['Assigned','Accepted','In Transit'].includes(tk.status)) || null;
    activeRef.current = active;
    setLoading(false); setRefresh(false);
  }, []);

  useEffect(() => { load(); }, []);

  // Realtime
  useEffect(() => {
    if (!userRef.current) return;
    const workerId = userRef.current.id;
    const ch = supabase.channel(`worker-dash-${workerId}`)
      .on('postgres_changes', { event:'INSERT', schema:'public', table:'task_assignments', filter:`worker_id=eq.${workerId}` }, () => { load(); })
      .on('postgres_changes', { event:'UPDATE', schema:'public', table:'tasks' }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userRef.current?.id]);

  const handleClockIn = async () => {
    if (!user) return;
    setClocking(true);
    // Request GPS
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      setGpsStatus('on');
      startGPS();
    }
    const { data } = await clockIn(user.id);
    setEntry(data); setClocking(false);
  };

  const handleClockOut = async () => {
    if (!user) return;
    setClocking(true);
    await clockOut(user.id);
    stopGPS();
    const e = await fetchTodayEntry(user.id);
    setEntry(e); setClocking(false);
  };

  const startGPS = async () => {
    setGpsStatus('on');
    locationSub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, timeInterval: 30000, distanceInterval: 20 },
      async loc => {
        const { latitude: lat, longitude: lng } = loc.coords;
        if (userRef.current) {
          await updateWorkerLocation(userRef.current.id, lat, lng);
          await saveLocationPoint(userRef.current.id, lat, lng, activeRef.current?.id || null);
        }
      }
    );
  };

  const stopGPS = () => {
    locationSub.current?.remove();
    locationSub.current = null;
    setGpsStatus('off');
  };

  const isClockedIn = !!entry?.clock_in && !entry?.clock_out;
  const activeTask  = tasks.find(t => ['Assigned','Accepted','In Transit'].includes(t.status));
  const myTasks     = tasks.slice(0, 5);

  const formatTime = (t: string | null) => {
    if (!t) return '—';
    const [h, m] = t.split(':');
    const h12 = parseInt(h) % 12 || 12;
    return `${h12}:${m} ${parseInt(h) >= 12 ? 'PM' : 'AM'}`;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: insets.top + 10, paddingBottom: 24, paddingHorizontal: 20 }}>
        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'Inter_400Regular' }}>Good day,</Text>
        <Text style={{ color: 'white', fontSize: 20, fontFamily: 'Inter_900Black', marginBottom: 16 }}>{user?.name?.split(' ')[0] || 'Worker'}</Text>

        {/* Clock card */}
        <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 18, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <View>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, fontFamily: 'Inter_400Regular' }}>
                {isClockedIn ? 'Clocked in since' : 'Currently clocked out'}
              </Text>
              {isClockedIn && <Text style={{ color: 'white', fontSize: 18, fontFamily: 'Inter_700Bold', marginTop: 2 }}>{formatTime(entry?.clock_in)}</Text>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: gpsStatus === 'on' ? C.pass : '#94A3B8' }} />
              <Text style={{ fontSize: 11, color: gpsStatus === 'on' ? '#86EFAC' : 'rgba(255,255,255,0.4)', fontFamily: 'Inter_600SemiBold' }}>GPS {gpsStatus === 'on' ? 'On' : 'Off'}</Text>
            </View>
          </View>

          <TouchableOpacity onPress={isClockedIn ? handleClockOut : handleClockIn} disabled={clocking}
            style={{ borderRadius: 14, height: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: isClockedIn ? C.fail : C.pass, opacity: clocking ? 0.7 : 1, flexDirection: 'row', gap: 8 }}>
            <Clock size={18} color="white" />
            <Text style={{ color: 'white', fontSize: 15, fontFamily: 'Inter_700Bold' }}>
              {clocking ? 'Processing…' : isClockedIn ? 'Clock Out' : 'Clock In'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>

        {/* Active task banner */}
        {activeTask && (
          <TouchableOpacity onPress={() => router.push(`/(worker)/tasks/${activeTask.id}` as any)}
            style={{ backgroundColor: C.warn + '18', borderWidth: 1.5, borderColor: C.warn + '40', borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.warn, alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={20} color="white" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, color: C.warn, fontFamily: 'Inter_700Bold', textTransform: 'uppercase', letterSpacing: 0.5 }}>Active Task</Text>
              <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{activeTask.contractor?.name || 'No contractor'}</Text>
              <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{activeTask.type} · {activeTask.status}</Text>
            </View>
            <ChevronRight size={18} color={C.warn} />
          </TouchableOpacity>
        )}

        {/* My Tasks */}
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8 }}>My Tasks</Text>
            <TouchableOpacity onPress={() => router.push('/(worker)/tasks/index' as any)}>
              <Text style={{ fontSize: 12, color: C.sky, fontFamily: 'Inter_600SemiBold' }}>View all</Text>
            </TouchableOpacity>
          </View>

          <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
            {loading ? [1,2,3].map(i => (
              <View key={i} style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Skeleton style={{ height: 14, width: '60%', marginBottom: 6 }} />
                <Skeleton style={{ height: 11, width: '40%' }} />
              </View>
            )) : myTasks.length === 0 ? (
              <View style={{ padding: 32, alignItems: 'center' }}>
                <Text style={{ color: C.text.muted, fontSize: 13 }}>No tasks assigned</Text>
              </View>
            ) : myTasks.map((task, i) => {
              const Icon = TASK_ICONS[task.type] || Package;
              const tm   = (C.type as any)[task.type] || C.type.Delivery;
              return (
                <TouchableOpacity key={task.id} onPress={() => router.push(`/(worker)/tasks/${task.id}` as any)}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: i < myTasks.length-1 ? 1 : 0, borderBottomColor: C.line, gap: 12 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: tm.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} color={tm.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{task.contractor?.name || 'No contractor'}</Text>
                    <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{task.type}</Text>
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
