import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Search, Package, RefreshCw, Wrench, Trash2, ChevronRight, Bell, Settings } from 'lucide-react-native';
import { fetchTasks, fetchCurrentUser } from '@/lib/api';
import { StatusBadge, TypeBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';
import type { Task } from '@/types';

const FILTERS = ['All', 'Active', 'Completed', 'Cancelled'];
const ICON_MAP: Record<string, any> = { Delivery: Package, 'Pick Up': RefreshCw, 'Set Up': Wrench, 'Tear Down': Trash2 };

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const [tasks,   setTasks]   = useState<Task[]>([]);
  const [filter,  setFilter]  = useState('All');
  const [search,  setSearch]  = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    const t = await fetchTasks();
    setTasks(t); setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, []);

  const filtered = tasks.filter(t => {
    const matchFilter = filter === 'All' || (filter === 'Active' ? !['Completed','Cancelled'].includes(t.status) : t.status === filter);
    const matchSearch = !search || t.contractor?.name?.toLowerCase().includes(search.toLowerCase()) || t.type.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Tasks</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity onPress={() => router.push('/(supervisor)/settings')} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
              <Settings size={16} color={C.text.secondary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(supervisor)/tasks/create')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.navy, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}>
              <Plus size={14} color="white" />
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>New</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 10, paddingHorizontal: 12, height: 40, marginBottom: 10 }}>
          <Search size={14} color={C.text.muted} style={{ marginRight: 8 }} />
          <TextInput style={{ flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }} placeholder="Search tasks…" placeholderTextColor={C.text.muted} value={search} onChangeText={setSearch} />
        </View>

        {/* Filters */}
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

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? (
          [1,2,3,4].map(i => <Skeleton key={i} style={{ height: 80, borderRadius: 14, marginBottom: 10 }} />)
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Package size={40} color={C.text.muted} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: C.text.secondary }}>No tasks found</Text>
          </View>
        ) : filtered.map(task => {
          const Icon = ICON_MAP[task.type] || Package;
          const tm   = (C.type as any)[task.type] || C.type.Delivery;
          return (
            <TouchableOpacity key={task.id} onPress={() => router.push(`/(supervisor)/tasks/${task.id}` as any)}
              activeOpacity={0.85}
              style={{ backgroundColor: 'white', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: tm.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={20} color={tm.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.contractor?.name || 'No contractor'}</Text>
                <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{task.type} · {new Date(task.created_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                  <StatusBadge status={task.status} />
                  {task.workers && task.workers.length > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                      <Text style={{ fontSize: 10, fontFamily: 'Inter_600SemiBold', color: C.text.muted }}>{task.workers.length} worker{task.workers.length !== 1 ? 's' : ''}</Text>
                    </View>
                  )}
                </View>
              </View>
              <ChevronRight size={16} color={C.text.muted} />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
