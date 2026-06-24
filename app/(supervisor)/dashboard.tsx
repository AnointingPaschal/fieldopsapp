import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Zap, Truck, Users, AlertTriangle, ChevronRight, Package, FileText, RefreshCw, Plus, Building2, Calendar, History } from 'lucide-react-native';
import { fetchTasks, fetchInventory, fetchCurrentUser } from '@/lib/api';
import type { Task, InventoryItem, Profile } from '@/types';

// Hardcoded visual mapping to prevent Hermes undefined crashes
const STATUS_META: Record<string, { bg: string; text: string; dot: string }> = {
  'Pending': { bg: '#fef9c3', text: '#ca8a04', dot: '#eab308' },
  'Assigned': { bg: '#e0e7ff', text: '#4f46e5', dot: '#6366f1' },
  'In Transit': { bg: '#ffedd5', text: '#ea580c', dot: '#f97316' },
  'Completed': { bg: '#dcfce3', text: '#16a34a', dot: '#22c55e' },
  'Cancelled': { bg: '#fee2e2', text: '#dc2626', dot: '#ef4444' }
};

const TYPE_META: Record<string, { color: string }> = {
  'Delivery': { color: '#3b82f6' },
  'Pick Up': { color: '#f59e0b' },
  'Set Up': { color: '#8b5cf6' },
  'Tear Down': { color: '#ef4444' }
};

const taskIcon: Record<string, any> = { 'Delivery': Package, 'Pick Up': RefreshCw, 'Set Up': Zap, 'Tear Down': Truck };

export default function SupervisorDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [user, setUser] = useState<Profile | null>(null);
  
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [t, inv, u] = await Promise.all([fetchTasks(), fetchInventory(), fetchCurrentUser()]);
      setTasks(t || []); 
      setInventory(inv || []); 
      setUser(u);
    } catch (e) {
      console.warn("Dashboard fetch error:", e);
    }
  };

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load().finally(() => setRefreshing(false));
  }, []);

  // Match Web Stats Logic
  const active = tasks.filter(t => t && !['Completed', 'Cancelled'].includes(t.status));
  const transit = tasks.filter(t => t && t.status === 'In Transit');
  const workers = new Set(tasks.flatMap(t => t?.workers?.map(w => w.id) || [])).size;
  const lowStock = inventory.filter(i => i && i.total_stock > 0 && (i.available_stock / i.total_stock) < 0.3).length;
  const filtered = filter === 'All' ? tasks : tasks.filter(t => t && t.status === filter);

  const STATS = [
    { label: 'Active Tasks', value: active.length, icon: Zap, color: '#0ea5e9', bg: '#e0f2fe' },
    { label: 'In Transit', value: transit.length, icon: Truck, color: '#f59e0b', bg: '#fef3c7' },
    { label: 'Workers On', value: workers, icon: Users, color: '#10b981', bg: '#d1fae5' },
    { label: 'Low Stock', value: lowStock, icon: AlertTriangle, color: '#ef4444', bg: '#fee2e2' },
  ];

  const QUICK_ACTIONS = [
    { label: 'New Task', sub: 'Create assignment', href: '/(supervisor)/tasks/create', primary: true },
    { label: 'Contractors', sub: 'View & manage', href: '/(supervisor)/contractors', primary: false },
    { label: 'Schedule', sub: 'Worker availability', href: '/(supervisor)/schedule', primary: false },
    { label: 'History', sub: 'Past tasks', href: '/(supervisor)/history', primary: false },
  ];

  const FILTERS = ['All', 'Pending', 'Assigned', 'In Transit', 'Completed', 'Cancelled'];

  return (
    <ScrollView 
      style={{ flex: 1, backgroundColor: '#f8fafc' }}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 16, paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0284c7" />}
    >
      {/* Header */}
      <View style={{ marginBottom: 24 }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: '#0f172a' }}>Dashboard</Text>
        <Text style={{ fontSize: 14, color: '#64748b', marginTop: 2 }}>Welcome back, {user?.name?.split(' ')[0] || 'Supervisor'}</Text>
      </View>

      {/* Web-Style 4-Card Stats Grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 32 }}>
        {STATS.map((s, i) => {
          const Icon = s.icon || Package;
          return (
            <View key={i} style={{ width: '48%', backgroundColor: 'white', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' }}>
              <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: s.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                <Icon size={16} color={s.color} />
              </View>
              {loading && !refreshing ? (
                <View style={{ height: 28, width: 48, backgroundColor: '#f1f5f9', borderRadius: 6, marginBottom: 4 }} />
              ) : (
                <Text style={{ fontSize: 24, fontWeight: '900', color: '#0f172a' }}>{s.value}</Text>
              )}
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748b' }}>{s.label}</Text>
            </View>
          );
        })}
      </View>

      {/* Quick Actions Grid */}
      <View style={{ marginBottom: 32 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 12 }}>Quick Actions</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          {QUICK_ACTIONS.map(({ label, sub, href, primary }, i) => (
            <TouchableOpacity 
              key={i} 
              onPress={() => router.push(href as any)}
              style={{ width: '48%', padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: primary ? '#0f172a' : '#e2e8f0', backgroundColor: primary ? '#0f172a' : 'white', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontWeight: '700', fontSize: 14, color: primary ? 'white' : '#0f172a' }}>{label}</Text>
                <Text style={{ fontSize: 11, marginTop: 2, color: primary ? '#94a3b8' : '#64748b' }}>{sub}</Text>
              </View>
              <ChevronRight size={16} color={primary ? '#475569' : '#cbd5e1'} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Tasks List */}
      <View style={{ marginBottom: 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a' }}>Tasks</Text>
        </View>

        {/* Horizontal Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8, paddingRight: 16 }}>
            {FILTERS.map(f => (
              <TouchableOpacity 
                key={f} 
                onPress={() => setFilter(f)} 
                style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: filter === f ? '#0f172a' : '#e2e8f0', backgroundColor: filter === f ? '#0f172a' : 'white', marginRight: 8 }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: filter === f ? 'white' : '#475569' }}>{f}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden' }}>
          {loading && !refreshing ? (
            <View style={{ padding: 16, gap: 12 }}>
              {[1, 2, 3].map(i => <View key={i} style={{ height: 56, backgroundColor: '#f1f5f9', borderRadius: 12 }} />)}
            </View>
          ) : filtered.length === 0 ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
              <FileText size={24} color="#94a3b8" style={{ marginBottom: 8 }} />
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#475569' }}>No tasks found</Text>
              <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Change your filter or create a new task</Text>
            </View>
          ) : (
            filtered.map((task, index) => {
              if (!task) return null;
              const sm = STATUS_META[task.status] || STATUS_META['Pending'];
              const tm = TYPE_META[task.type] || TYPE_META['Delivery'];
              const Icon = taskIcon[task.type] || Package;
              
              return (
                <TouchableOpacity 
                  key={task.id || index} 
                  onPress={() => router.push(`/(supervisor)/tasks/${task.id}`)}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: index !== filtered.length - 1 ? 1 : 0, borderBottomColor: '#f1f5f9' }}
                >
                  <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: (tm?.color || '#3b82f6') + '18', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                    <Icon size={18} color={tm?.color || '#3b82f6'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
                      <Text style={{ fontWeight: '700', fontSize: 14, color: '#0f172a' }} numberOfLines={1}>
                        {task.contractor?.name || 'No contractor'}
                      </Text>
                      <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12, backgroundColor: sm?.bg || '#fef9c3', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: sm?.dot || '#eab308' }} />
                        <Text style={{ fontSize: 10, fontWeight: '700', color: sm?.text || '#ca8a04' }}>{task.status}</Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 12, color: '#64748b' }} numberOfLines={1}>
                      {task.type}
                      {task.workers && task.workers.length > 0 && ` · ${task.workers.map(w => w.name.split(' ')[0]).join(', ')}`}
                    </Text>
                  </View>
                  <ChevronRight size={16} color="#cbd5e1" />
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </View>

      {/* Inventory Mini-list */}
      <View style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#0f172a' }}>Inventory</Text>
          <TouchableOpacity onPress={() => router.push('/(supervisor)/inventory')}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0284c7' }}>View all</Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ backgroundColor: 'white', borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden' }}>
          {loading && !refreshing ? (
            <View style={{ padding: 16, gap: 12 }}>
              {[1, 2, 3].map(i => <View key={i} style={{ height: 40, backgroundColor: '#f1f5f9', borderRadius: 8 }} />)}
            </View>
          ) : inventory.length === 0 ? (
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 32 }}>
              <Package size={20} color="#94a3b8" style={{ marginBottom: 8 }} />
              <Text style={{ fontSize: 13, color: '#64748b' }}>No inventory items</Text>
            </View>
          ) : (
            inventory.slice(0, 7).map((inv, index) => {
              if (!inv) return null;
              const pct = inv.total_stock > 0 ? inv.available_stock / inv.total_stock : 0;
              const barColor = pct < 0.2 ? '#dc2626' : pct < 0.4 ? '#d97706' : '#16a34a';
              
              return (
                <View key={inv.id || index} style={{ padding: 16, borderBottomWidth: index !== Math.min(inventory.length, 7) - 1 ? 1 : 0, borderBottomColor: '#f1f5f9' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f172a' }}>{inv.name}</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: barColor }}>
                      {inv.available_stock} <Text style={{ fontSize: 11, fontWeight: '400', color: '#64748b' }}>/ {inv.total_stock}</Text>
                    </Text>
                  </View>
                  <View style={{ height: 6, backgroundColor: '#f1f5f9', borderRadius: 3, overflow: 'hidden', width: '100%' }}>
                    <View style={{ height: '100%', borderRadius: 3, width: `${Math.max(pct * 100, 2)}%`, backgroundColor: barColor }} />
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}
