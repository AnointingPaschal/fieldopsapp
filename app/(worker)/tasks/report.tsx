import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, FileText, Download, CheckCircle, AlertTriangle, Package } from 'lucide-react-native';
import { fetchTask, fetchItemRecovery, fetchCurrentUser } from '@/lib/api';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

export default function TaskReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets  = useSafeAreaInsets();
  const [task,     setTask]     = useState<any>(null);
  const [recovery, setRecovery] = useState<any[]>([]);
  const [user,     setUser]     = useState<any>(null);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      const [t, rec, u] = await Promise.all([fetchTask(id), fetchItemRecovery(id), fetchCurrentUser()]);
      setTask(t); setRecovery(rec); setUser(u); setLoading(false);
    };
    load();
  }, [id]);

  const totalAssigned  = recovery.reduce((s, r) => s + r.quantity_assigned, 0);
  const totalRecovered = recovery.reduce((s, r) => s + r.quantity_recovered, 0);
  const totalDamaged   = recovery.reduce((s, r) => s + r.quantity_damaged, 0);
  const totalMissing   = recovery.reduce((s, r) => s + r.quantity_missing, 0);

  const completedDate = task?.completed_at ? new Date(task.completed_at).toLocaleDateString('en-CA', { weekday:'long', year:'numeric', month:'long', day:'numeric' }) : '';
  const completedTime = task?.completed_at ? new Date(task.completed_at).toLocaleTimeString('en-CA', { hour:'2-digit', minute:'2-digit', hour12:true }) : '';

  const items = recovery.length > 0 ? recovery : (task?.items || []).map(({ item, quantity }: any) => ({ item:{ name:item.name }, quantity_assigned:quantity, quantity_recovered:quantity, quantity_damaged:0, quantity_missing:0, notes:'' }));

  return (
    <View style={{ flex: 1, backgroundColor: '#F5EDE4' }}>
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={16} color="white" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ color: 'white', fontSize: 15, fontFamily: 'Inter_700Bold' }}>Completion Report</Text>
          <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'Inter_400Regular' }}>{task?.type}</Text>
        </View>
        <TouchableOpacity onPress={() => Alert.alert('Download', 'PDF download available on web browser.')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.brand, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Download size={14} color="white" />
          <Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>Export</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ padding: 16, gap: 12 }}>
          {[1,2,3].map(i => <Skeleton key={i} style={{ height: 80, borderRadius: 14 }} />)}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          {/* Company header */}
          <View style={{ backgroundColor: C.navy, borderRadius: 16, padding: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <View>
                <Text style={{ color: C.brand, fontSize: 20, fontFamily: 'Inter_900Black' }}>Alberta</Text>
                <Text style={{ color: 'white', fontSize: 18, fontFamily: 'Inter_900Black' }}>Safety Control</Text>
                <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10, fontFamily: 'Inter_400Regular', marginTop: 2 }}>Oilfield Safety Specialists</Text>
              </View>
              <View style={{ backgroundColor: '#6B21A8', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={{ color: 'white', fontSize: 10, fontFamily: 'Inter_900Black', textTransform: 'uppercase' }}>{task?.type?.replace(' ','/')}</Text>
              </View>
            </View>
          </View>

          {/* Job details */}
          <View style={{ backgroundColor: 'white', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
            <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ fontSize: 12, fontFamily: 'Inter_700Bold', color: C.text.primary, textTransform: 'uppercase', letterSpacing: 0.5 }}>Job Details</Text>
            </View>
            {[
              { label:'Contractor:', value: task?.contractor?.name || '—', bold: true },
              { label:'Location:', value: task?.contractor?.address || '—' },
              { label:'Date & Time:', value: `${completedDate} — ${completedTime}`, bold: true, color: '#6B21A8' },
            ].map(({ label, value, bold, color }) => (
              <View key={label} style={{ flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
                <Text style={{ width: 90, fontSize: 12, fontFamily: 'Inter_700Bold', color: C.text.muted }}>{label}</Text>
                <Text style={{ flex: 1, fontSize: 12, fontFamily: bold ? 'Inter_700Bold' : 'Inter_400Regular', color: color || C.text.primary }}>{value}</Text>
              </View>
            ))}
          </View>

          {/* Items table */}
          <View style={{ backgroundColor: 'white', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
            <View style={{ backgroundColor: '#6B21A8', padding: 12 }}>
              <Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold', textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' }}>
                Items — {task?.type?.toUpperCase()}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: '#6B21A8', paddingVertical: 8, paddingHorizontal: 12 }}>
              {['#','Item','Qty','Notes / Condition'].map((h, i) => (
                <Text key={h} style={{ flex: i === 0 ? 0.3 : i === 1 ? 2 : i === 2 ? 0.6 : 1, fontSize: 10, fontFamily: 'Inter_700Bold', color: 'white', textTransform: 'uppercase' }}>{h}</Text>
              ))}
            </View>
            {items.map((r: any, i: number) => {
              const name      = r.item?.name || r.name || '—';
              const damaged   = r.quantity_damaged  || 0;
              const missing   = r.quantity_missing  || 0;
              const recovered = r.quantity_recovered || r.assigned || 0;
              const condParts: string[] = [];
              if (missing  > 0) condParts.push(`${missing} Not Found`);
              if (damaged  > 0) condParts.push(`${damaged} Damaged`);
              if (!condParts.length) condParts.push('All Recovered');
              const hasIssue = missing > 0 || damaged > 0;
              return (
                <View key={i} style={{ flexDirection:'row', padding:12, backgroundColor:i%2===0?'white':'#F8FAFC', borderTopWidth:1, borderTopColor:C.line }}>
                  <Text style={{ flex:0.3, fontSize:12, color:C.text.muted }}>{i+1}</Text>
                  <Text style={{ flex:2, fontSize:12, fontFamily:'Inter_500Medium', color:C.text.primary }}>{name}</Text>
                  <Text style={{ flex:0.6, fontSize:13, fontFamily:'Inter_700Bold', color:'#6B21A8', textAlign:'center' }}>{r.quantity_assigned}</Text>
                  <Text style={{ flex:1, fontSize:11, fontFamily:'Inter_600SemiBold', color:hasIssue?C.fail:C.pass }}>{condParts.join(' · ')}</Text>
                </View>
              );
            })}
            <View style={{ flexDirection:'row', padding:12, backgroundColor:'#F1F5F9', borderTopWidth:2, borderTopColor:C.line }}>
              <Text style={{ flex:0.3 }} /><Text style={{ flex:2, fontSize:12, fontFamily:'Inter_700Bold', color:C.text.primary }}>Total:</Text>
              <Text style={{ flex:0.6, fontSize:13, fontFamily:'Inter_900Black', color:'#6B21A8', textAlign:'center' }}>{totalAssigned}</Text>
              <Text style={{ flex:1, fontSize:10, color:C.text.muted }}>{totalRecovered} Rec · {totalDamaged} Dmg · {totalMissing} NF</Text>
            </View>
          </View>

          {/* Discrepancy note */}
          {(totalMissing > 0 || totalDamaged > 0) && (
            <View style={{ backgroundColor: '#FEF3C7', borderWidth: 2, borderColor: '#F59E0B', borderRadius: 14, padding: 14, flexDirection: 'row', gap: 10 }}>
              <AlertTriangle size={20} color={C.warn} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontFamily: 'Inter_700Bold', color: '#92400E', marginBottom: 3 }}>NOTE:</Text>
                <Text style={{ fontSize: 12, color: '#92400E', fontFamily: 'Inter_400Regular', lineHeight: 18 }}>
                  {totalMissing > 0 ? `${totalMissing} item(s) could not be located. ` : ''}
                  {totalDamaged > 0 ? `${totalDamaged} item(s) returned with damage. ` : ''}
                </Text>
              </View>
            </View>
          )}

          {/* Collection confirmation */}
          <View style={{ backgroundColor: 'white', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
            <View style={{ backgroundColor: '#F8FAFC', padding: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <Text style={{ fontSize: 12, fontFamily: 'Inter_700Bold', color: C.text.primary, textTransform: 'uppercase', letterSpacing: 0.5 }}>Collection Confirmation</Text>
            </View>
            <View style={{ padding: 14, gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>Date & Time:</Text>
                  <Text style={{ fontSize: 12, fontFamily: 'Inter_700Bold', color: '#6B21A8', marginTop: 2 }}>{completedDate}</Text>
                  <Text style={{ fontSize: 12, fontFamily: 'Inter_600SemiBold', color: '#6B21A8' }}>{completedTime}</Text>
                </View>
                <View style={{ borderBottomWidth: 1, borderBottomColor: C.text.primary, width: 140 }}>
                  <Text style={{ fontSize: 10, color: C.text.muted, textAlign: 'center' }}>Supervisor Signature</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{task?.type} done by:</Text>
                  <Text style={{ fontSize: 20, fontFamily: 'Inter_900Black', color: C.text.primary, textTransform: 'uppercase', marginTop: 2 }}>{user?.name?.split(' ')[0] || 'WORKER'}</Text>
                </View>
                <View style={{ borderBottomWidth: 1, borderBottomColor: C.text.primary, width: 140 }}>
                  <Text style={{ fontSize: 10, color: C.text.muted, textAlign: 'center' }}>Client Signature</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14 }}>
            <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular', textAlign: 'center', fontStyle: 'italic', lineHeight: 18 }}>
              "ALL Hours MUST be signed and authorized by supervisor before being sent in"{'\n'}
              *time cards must be scanned and sent to admin@albertasafetycontrol.com every second Friday
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}
