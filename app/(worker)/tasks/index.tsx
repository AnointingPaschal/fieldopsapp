import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Package, RefreshCw, Wrench, Trash2, ChevronRight } from 'lucide-react-native';
import { fetchCurrentUser, fetchWorkerTasks } from '@/lib/api';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

const FILTERS = ['All','Active','Completed'];
const ICONS: Record<string,any> = { Delivery: Package, 'Pick Up': RefreshCw, 'Set Up': Wrench, 'Tear Down': Trash2 };

export default function WorkerTasksScreen() {
  const insets = useSafeAreaInsets();
  const [tasks,   setTasks]   = useState<any[]>([]);
  const [filter,  setFilter]  = useState('All');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    const u = await fetchCurrentUser();
    if (!u) { setLoading(false); return; }
    const t = await fetchWorkerTasks(u.id);
    setTasks(t); setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, []);

  const filtered = tasks.filter(t => {
    if (filter === 'Active') return !['Completed','Cancelled'].includes(t.status);
    if (filter === 'Completed') return t.status === 'Completed';
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 12 }}>My Tasks</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {FILTERS.map(f => (
              <TouchableOpacity key={f} onPress={() => setFilter(f)}
                style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: filter === f ? C.navy : '#F1F5F9' }}>
                <Text style={{ fontSize: 12, fontFamily: 'Inter_600SemiBold', color: filter === f ? 'white' : C.text.secondary }}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, gap: 10, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 90, borderRadius: 14 }} />) :
          filtered.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 60 }}>
              <Package size={40} color={C.text.muted} />
              <Text style={{ color: C.text.muted, fontSize: 14, fontFamily: 'Inter_600SemiBold', marginTop: 12 }}>No tasks</Text>
            </View>
          ) : filtered.map(task => {
            const Icon = ICONS[task.type] || Package;
            const tm   = (C.type as any)[task.type] || C.type.Delivery;
            return (
              <TouchableOpacity key={task.id} onPress={() => router.push(`/(worker)/tasks/${task.id}` as any)} activeOpacity={0.85}
                style={{ backgroundColor: 'white', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: tm.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={20} color={tm.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.contractor?.name || 'No contractor'}</Text>
                  <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{task.type} · {new Date(task.created_at).toLocaleDateString('en-CA',{month:'short',day:'numeric'})}</Text>
                  <View style={{ marginTop: 6 }}><StatusBadge status={task.status} /></View>
                </View>
                <ChevronRight size={16} color={C.text.muted} />
              </TouchableOpacity>
            );
          })
        }
      </ScrollView>
    </View>
  );
}
