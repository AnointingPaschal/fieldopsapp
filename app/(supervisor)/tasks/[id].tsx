import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, MapPin, Phone, Mail, Package, Users, Clock, CheckCircle, XCircle, FileText, AlertTriangle, ChevronRight } from 'lucide-react-native';
import { fetchTask, updateTaskStatus, fetchCurrentUser, fetchItemRecovery } from '@/lib/api';
import { StatusBadge, TypeBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';
import type { Task } from '@/types';

export default function SupervisorTaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets  = useSafeAreaInsets();
  const [task,     setTask]     = useState<Task | null>(null);
  const [recovery, setRecovery] = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [acting,   setActing]   = useState(false);

  const load = async () => {
    if (!id) return;
    const [t, rec] = await Promise.all([fetchTask(id), fetchItemRecovery(id)]);
    setTask(t); setRecovery(rec); setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  const cancelTask = () => {
    Alert.alert('Cancel Task', 'Are you sure you want to cancel this task?', [
      { text: 'No' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: async () => {
        setActing(true);
        await updateTaskStatus(id!, 'Cancelled');
        load(); setActing(false);
      }},
    ]);
  };

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
      <View style={{ padding: 16 }}><Skeleton style={{ height: 200, borderRadius: 16 }} /></View>
    </View>
  );

  if (!task) return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.text.muted }}>Task not found</Text>
    </View>
  );

  const tm  = (C.type as any)[task.type] || C.type.Delivery;
  const isPickup = task.type === 'Pick Up' || task.type === 'Tear Down';
  const hasDiscrepancy = recovery.some((r: any) => r.quantity_damaged > 0 || r.quantity_missing > 0);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={16} color={C.text.secondary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.type}</Text>
          <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{new Date(task.created_at).toLocaleDateString('en-CA', { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
        </View>
        <StatusBadge status={task.status} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>

        {/* Status card */}
        <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: tm.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Package size={20} color={tm.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontFamily: 'Inter_900Black', color: C.text.primary }}>{task.type}</Text>
              <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>
                {task.rental_start ? new Date(task.rental_start).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '—'}
                {task.rental_end ? ` → ${new Date(task.rental_end).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}` : ''}
              </Text>
            </View>
            {isPickup && task.status === 'Completed' && (
              <TouchableOpacity onPress={() => router.push(`/(supervisor)/tasks/${task.id}/report` as any)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F1F5F9', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                <FileText size={13} color={C.sky} />
                <Text style={{ fontSize: 11, color: C.sky, fontFamily: 'Inter_600SemiBold' }}>Report</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Actions */}
          {!['Completed','Cancelled'].includes(task.status) && (
            <TouchableOpacity onPress={cancelTask} disabled={acting}
              style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, padding: 12, alignItems: 'center' }}>
              <Text style={{ color: C.fail, fontFamily: 'Inter_700Bold', fontSize: 13 }}>Cancel Task</Text>
            </TouchableOpacity>
          )}
          {task.status === 'Completed' && (
            <View style={{ backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <CheckCircle size={16} color={C.pass} />
              <Text style={{ color: C.pass, fontFamily: 'Inter_700Bold', fontSize: 13 }}>Completed {task.completed_at ? new Date(task.completed_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : ''}</Text>
            </View>
          )}
        </View>

        {/* Contractor */}
        <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
          <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>Contractor & Site</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: 'white', fontFamily: 'Inter_900Black', fontSize: 16 }}>{task.contractor?.name?.[0] || '?'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.contractor?.name || '—'}</Text>
              {task.contractor?.address && (
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 4 }}>
                  <MapPin size={12} color={C.text.muted} style={{ marginTop: 2 }} />
                  <Text style={{ fontSize: 12, color: C.text.secondary, fontFamily: 'Inter_400Regular', flex: 1 }}>{task.contractor.address}</Text>
                </View>
              )}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                {task.contractor?.phone && (
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${task.contractor!.phone}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                    <Phone size={12} color={C.sky} />
                    <Text style={{ fontSize: 11, color: C.sky, fontFamily: 'Inter_600SemiBold' }}>Call</Text>
                  </TouchableOpacity>
                )}
                {task.contractor?.email && (
                  <TouchableOpacity onPress={() => Linking.openURL(`mailto:${task.contractor!.email}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}>
                    <Mail size={12} color={C.pass} />
                    <Text style={{ fontSize: 11, color: C.pass, fontFamily: 'Inter_600SemiBold' }}>Email</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Workers */}
        {task.workers && task.workers.length > 0 && (
          <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>Assigned Workers ({task.workers.length})</Text>
            {task.workers.map(w => (
              <View key={w.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>{w.name.split(' ').map((n: string) => n[0]).join('').slice(0,2)}</Text>
                </View>
                <View>
                  <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{w.name}</Text>
                  <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{w.job_title}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Items with recovery status */}
        {task.items && task.items.length > 0 && (
          <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8 }}>Equipment ({task.items.length})</Text>
              {recovery.length > 0 && <Text style={{ fontSize: 10, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase' }}>Recovery Status</Text>}
            </View>
            {task.items.map(({ item, quantity }, i) => {
              const rec = recovery.find((r: any) => r.item_id === item.id);
              const hasIssue = rec && (rec.quantity_damaged > 0 || rec.quantity_missing > 0);
              return (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, borderBottomWidth: i < task.items!.length - 1 ? 1 : 0, borderBottomColor: C.line, backgroundColor: hasIssue ? '#FFF5F5' : 'transparent', borderRadius: hasIssue ? 8 : 0, paddingHorizontal: hasIssue ? 8 : 0, marginHorizontal: hasIssue ? -8 : 0 }}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={{ fontSize: 13, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{item.name}</Text>
                      {hasIssue && <AlertTriangle size={13} color={C.fail} />}
                    </View>
                    {rec && (
                      <View style={{ flexDirection: 'row', gap: 10, marginTop: 3 }}>
                        <Text style={{ fontSize: 11, color: C.pass, fontFamily: 'Inter_600SemiBold' }}>✓ {rec.quantity_recovered} back</Text>
                        {rec.quantity_damaged > 0 && <Text style={{ fontSize: 11, color: C.warn, fontFamily: 'Inter_600SemiBold' }}>⚠ {rec.quantity_damaged} damaged</Text>}
                        {rec.quantity_missing > 0 && <Text style={{ fontSize: 11, color: C.fail, fontFamily: 'Inter_600SemiBold' }}>✕ {rec.quantity_missing} not found</Text>}
                      </View>
                    )}
                    {rec?.notes && <Text style={{ fontSize: 10, color: C.text.muted, fontFamily: 'Inter_400Regular', fontStyle: 'italic', marginTop: 2 }}>"{rec.notes}"</Text>}
                  </View>
                  <Text style={{ fontSize: 13, fontFamily: 'Inter_700Bold', color: C.text.primary }}>×{quantity} {item.unit}</Text>
                </View>
              );
            })}
            {hasDiscrepancy && (
              <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={14} color={C.fail} />
                <Text style={{ fontSize: 12, color: C.fail, fontFamily: 'Inter_600SemiBold' }}>Item discrepancies — review PDF report</Text>
              </View>
            )}
          </View>
        )}

        {/* Notes */}
        {task.supervisor_notes && (
          <View style={{ backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 14, padding: 14 }}>
            <Text style={{ fontSize: 10, fontFamily: 'Inter_700Bold', color: C.sky, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>Supervisor Notes</Text>
            <Text style={{ fontSize: 13, color: C.text.secondary, fontFamily: 'Inter_400Regular', lineHeight: 20 }}>{task.supervisor_notes}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
