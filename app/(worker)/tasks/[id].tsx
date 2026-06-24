import { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator, Image, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Package, RefreshCw, Wrench, Trash2, MapPin, Phone, CheckCircle, Camera, FileText, AlertTriangle, Plus, X, Minus, ClipboardCheck } from 'lucide-react-native';
import { fetchTask, updateTaskStatus, fetchCurrentUser, completeTaskWithLocation, addTaskUpdate, uploadTaskPhoto, fetchTaskUpdates, saveItemRecovery, completeTaskAndRestock } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { StatusBadge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

const ICONS: Record<string,any> = { Delivery:Package, 'Pick Up':RefreshCw, 'Set Up':Wrench, 'Tear Down':Trash2 };
const STATUS_FLOW: Record<string,{next:string;label:string;color:string}|null> = {
  Pending:    { next:'Accepted',   label:'Accept Task',   color:C.sky   },
  Assigned:   { next:'Accepted',   label:'Accept Task',   color:C.sky   },
  Accepted:   { next:'In Transit', label:'Start Journey', color:C.warn  },
  'In Transit':{ next:'Completed', label:'Mark Complete', color:C.pass  },
  Completed:  null,
  Cancelled:  null,
};
const isPickup = (t: string) => t === 'Pick Up' || t === 'Tear Down';

type PhotoEntry = { uri: string };
type RecoveryRow = { item_id:string; name:string; unit:string; assigned:number; recovered:number; damaged:number; missing:number; notes:string };

export default function WorkerTaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets  = useSafeAreaInsets();
  const [task,     setTask]     = useState<any>(null);
  const [user,     setUser]     = useState<any>(null);
  const [updates,  setUpdates]  = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [acting,   setActing]   = useState(false);
  const [modal,    setModal]    = useState<'complete'|'verify'|'note'|null>(null);
  const [photos,   setPhotos]   = useState<PhotoEntry[]>([]);
  const [notes,    setNotes]    = useState('');
  const [recovery, setRecovery] = useState<RecoveryRow[]>([]);

  const load = async () => {
    if (!id) return;
    const [t, u, upd] = await Promise.all([fetchTask(id), fetchCurrentUser(), fetchTaskUpdates(id)]);
    setTask(t); setUser(u); setUpdates(upd); setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!id) return;
    const ch = supabase.channel(`task-detail-mobile-${id}`)
      .on('postgres_changes', { event:'UPDATE', schema:'public', table:'tasks', filter:`id=eq.${id}` }, p => {
        setTask((prev: any) => prev ? { ...prev, ...p.new } : prev);
      }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  const pickPhoto = async () => {
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: false, quality: 0.7 });
    if (!r.canceled) setPhotos(p => [...p, { uri: r.assets[0].uri }]);
  };

  const openVerify = () => {
    if (!task?.items?.length) { setModal('complete'); return; }
    setRecovery(task.items.map(({ item, quantity }: any) => ({ item_id:item.id, name:item.name, unit:item.unit, assigned:quantity, recovered:quantity, damaged:0, missing:0, notes:'' })));
    setPhotos([]); setNotes('');
    setModal('verify');
  };

  const updateRow = (idx: number, field: keyof RecoveryRow, val: any) => {
    setRecovery(prev => {
      const rows = [...prev];
      rows[idx] = { ...rows[idx], [field]: val };
      const r = rows[idx];
      const used = (field==='recovered'?val:r.recovered)+(field==='damaged'?val:r.damaged)+(field==='missing'?val:r.missing);
      if (used > r.assigned) rows[idx] = { ...rows[idx], [field]: Math.max(0,val-(used-r.assigned)) };
      return rows;
    });
  };

  const handleStatusChange = async (nextStatus: string) => {
    if (!task || !user) return;
    if (nextStatus === 'Completed') {
      if (isPickup(task.type)) { openVerify(); return; }
      setPhotos([]); setNotes(''); setModal('complete'); return;
    }
    setActing(true);
    await updateTaskStatus(task.id, nextStatus);
    await addTaskUpdate({ task_id:task.id, worker_id:user.id, type:'status', content:nextStatus });
    load(); setActing(false);
  };

  const handleVerifyComplete = async () => {
    if (photos.length === 0) { Alert.alert('Photo Required','Please take at least one completion photo.'); return; }
    if (!task || !user) return;
    setActing(true);

    // 1. Save Discrepancies First
    await saveItemRecovery(recovery.map(r => ({ task_id:task.id, item_id:r.item_id, quantity_assigned:r.assigned, quantity_recovered:r.recovered, quantity_damaged:r.damaged, quantity_missing:r.missing, notes:r.notes||undefined })));

    let lat: number|null=null, lng: number|null=null;
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      lat = loc.coords.latitude; lng = loc.coords.longitude;
    } catch {}

    const urls: string[] = [];
    for (const p of photos) {
      const url = await uploadTaskPhoto(p.uri, task.id, user.id);
      if (url) urls.push(url);
    }

    const hasDiscrep = recovery.some(r => r.damaged > 0 || r.missing > 0);
    
    // 2. Add final logs and coordinates before backend locks it
    await completeTaskWithLocation(task.id, user.id, lat, lng, notes || (hasDiscrep ? 'Completed with item discrepancies.' : undefined), urls[0]);

    for (let i = 1; i < urls.length; i++) {
      await addTaskUpdate({ task_id:task.id, worker_id:user.id, type:'photo', photo_url:urls[i] });
    }

    // 3. Trigger Smart Backend Restock
    const { success } = await completeTaskAndRestock(task.id);

    if (!success) {
      Alert.alert("Warning", "Task marked complete, but there was an issue updating the global inventory stock.");
    }

    setModal(null); setPhotos([]); setNotes([]);
    load(); setActing(false);
  };

  const handleComplete = async () => {
    if (photos.length === 0) { Alert.alert('Photo Required','Please take at least one completion photo.'); return; }
    if (!task || !user) return;
    setActing(true);
    
    let lat: number|null=null, lng: number|null=null;
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      lat = loc.coords.latitude; lng = loc.coords.longitude;
    } catch {}
    
    const urls: string[] = [];
    for (const p of photos) {
      const url = await uploadTaskPhoto(p.uri, task.id, user.id);
      if (url) urls.push(url);
    }
    
    await completeTaskWithLocation(task.id, user.id, lat, lng, notes||undefined, urls[0]);
    for (let i = 1; i < urls.length; i++) await addTaskUpdate({ task_id:task.id, worker_id:user.id, type:'photo', photo_url:urls[i] });
    
    // Trigger Smart Backend Restock
    const { success } = await completeTaskAndRestock(task.id);
    
    if (!success) {
      Alert.alert("Warning", "Task marked complete, but there was an issue updating the global inventory stock.");
    }

    setModal(null); setPhotos([]); setNotes('');
    load(); setActing(false);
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

  const nextAction = STATUS_FLOW[task.status];
  const pickup     = isPickup(task.type);
  const Icon       = ICONS[task.type] || Package;
  const tm         = (C.type as any)[task.type] || C.type.Delivery;

  const PhotoStrip = () => (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, marginBottom: 8 }}>PHOTOS ({photos.length}) — at least 1 required</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {photos.map((p, i) => (
            <View key={i} style={{ width: 80, height: 80, borderRadius: 12, overflow: 'hidden', position: 'relative' }}>
              <Image source={{ uri: p.uri }} style={{ width: 80, height: 80 }} />
              <TouchableOpacity onPress={() => setPhotos(prev => prev.filter((_,pi) => pi !== i))}
                style={{ position:'absolute', top:4, right:4, width:20, height:20, borderRadius:10, backgroundColor:'rgba(0,0,0,0.6)', alignItems:'center', justifyContent:'center' }}>
                <X size={10} color="white" />
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity onPress={pickPhoto}
            style={{ width: 80, height: 80, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={24} color={C.text.muted} />
            <Text style={{ fontSize: 10, color: C.text.muted, marginTop: 4 }}>Add</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={16} color={C.text.secondary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.type}</Text>
          <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{new Date(task.created_at).toLocaleDateString('en-CA',{month:'long',day:'numeric',year:'numeric'})}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <StatusBadge status={task.status} />
          {pickup && task.status === 'Completed' && (
            <TouchableOpacity onPress={() => router.push(`/(worker)/tasks/${task.id}/report` as any)}
              style={{ flexDirection:'row', alignItems:'center', gap:4, backgroundColor:'#F1F5F9', borderRadius:8, paddingHorizontal:8, paddingVertical:6 }}>
              <FileText size={12} color={C.sky} />
              <Text style={{ fontSize:11, color:C.sky, fontFamily:'Inter_600SemiBold' }}>Report</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
        {/* Action button */}
        {nextAction && !['Completed','Cancelled'].includes(task.status) && (
          <TouchableOpacity onPress={() => handleStatusChange(nextAction.next)} disabled={acting}
            style={{ borderRadius: 14, height: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: nextAction.color, opacity: acting ? 0.7 : 1, flexDirection: 'row', gap: 8 }}>
            {acting ? <ActivityIndicator color="white" /> : (
              <>
                {nextAction.next === 'Completed' && <ClipboardCheck size={18} color="white" />}
                <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 }}>
                  {nextAction.next === 'Completed' ? (pickup ? 'Verify & Complete' : 'Mark Complete') : nextAction.label}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
        {task.status === 'Completed' && (
          <View style={{ backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', borderRadius: 14, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <CheckCircle size={18} color={C.pass} />
            <Text style={{ color: C.pass, fontFamily: 'Inter_700Bold', fontSize: 14 }}>Task Completed</Text>
          </View>
        )}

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
              {task.contractor?.phone && (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${task.contractor.phone}`)} style={{ flexDirection:'row', alignItems:'center', gap:4, marginTop:8, alignSelf:'flex-start', backgroundColor:'#EFF6FF', borderRadius:8, paddingHorizontal:10, paddingVertical:6 }}>
                  <Phone size={12} color={C.sky} />
                  <Text style={{ fontSize:11, color:C.sky, fontFamily:'Inter_600SemiBold' }}>{task.contractor.phone}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Items */}
        {task.items && task.items.length > 0 && (
          <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 }}>
              {pickup ? 'Items to Collect' : 'Equipment'} ({task.items.length})
            </Text>
            {task.items.map(({ item, quantity }: any, i: number) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: i < task.items.length-1 ? 1 : 0, borderBottomColor: C.line, gap: 10 }}>
                <Package size={16} color={C.text.muted} />
                <Text style={{ flex: 1, fontSize: 13, fontFamily: 'Inter_500Medium', color: C.text.primary }}>{item.name}</Text>
                <Text style={{ fontSize: 13, fontFamily: 'Inter_700Bold', color: C.text.primary }}>×{quantity} {item.unit}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Notes */}
        {task.supervisor_notes && (
          <View style={{ backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 14, padding: 14 }}>
            <Text style={{ fontSize: 10, fontFamily: 'Inter_700Bold', color: C.sky, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>Supervisor Notes</Text>
            <Text style={{ fontSize: 13, color: C.text.secondary, fontFamily: 'Inter_400Regular', lineHeight: 20 }}>{task.supervisor_notes}</Text>
          </View>
        )}

        {/* Activity */}
        {updates.length > 0 && (
          <View>
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 }}>Activity</Text>
            {updates.map((u: any) => (
              <View key={u.id} style={{ backgroundColor: 'white', borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: C.line, flexDirection: 'row', gap: 10 }}>
                <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: u.type==='photo'?C.warn+'20':u.type==='issue'?C.fail+'20':C.pass+'20', alignItems:'center', justifyContent:'center' }}>
                  {u.type==='photo' ? <Camera size={14} color={C.warn} /> : u.type==='issue' ? <AlertTriangle size={14} color={C.fail} /> : <CheckCircle size={14} color={C.pass} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted }}>{u.type} — {u.worker?.name}</Text>
                  {u.content && <Text style={{ fontSize: 12, color: C.text.secondary, marginTop: 3 }}>{u.content}</Text>}
                  {u.photo_url && <Image source={{ uri: u.photo_url }} style={{ width: '100%', height: 160, borderRadius: 10, marginTop: 8 }} resizeMode="cover" />}
                  <Text style={{ fontSize: 10, color: C.text.muted, marginTop: 4 }}>{new Date(u.created_at).toLocaleString('en-CA',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Verify Modal */}
      <Modal visible={modal === 'verify'} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ backgroundColor: C.navy, padding: 16, paddingTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Text style={{ color: 'white', fontSize: 16, fontFamily: 'Inter_700Bold' }}>Verify Items — {task.type}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 }}>Confirm quantities recovered</Text>
            </View>
            <TouchableOpacity onPress={() => setModal(null)}><X size={20} color="rgba(255,255,255,0.7)" /></TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            {recovery.map((row, i) => {
              const hasD = row.damaged > 0 || row.missing > 0;
              return (
                <View key={row.item_id} style={{ backgroundColor: hasD ? '#FFF5F5' : 'white', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: hasD ? '#FECACA' : C.line }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <View>
                      <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{row.name}</Text>
                      <Text style={{ fontSize: 11, color: C.text.muted }}>Assigned: {row.assigned} {row.unit}</Text>
                    </View>
                    {hasD && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FEF2F2', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
                        <AlertTriangle size={12} color={C.fail} />
                        <Text style={{ fontSize: 11, color: C.fail, fontFamily: 'Inter_600SemiBold' }}>Discrepancy</Text>
                      </View>
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {([{key:'recovered',label:'Recovered',color:C.pass},{key:'damaged',label:'Damaged',color:C.warn},{key:'missing',label:'Not Found',color:C.fail}] as const).map(({key,label,color}) => (
                      <View key={key} style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10, fontFamily: 'Inter_700Bold', color, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>{label}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                          <TouchableOpacity onPress={() => updateRow(i, key, Math.max(0, (row as any)[key]-1))} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                            <Minus size={12} color={C.text.secondary} />
                          </TouchableOpacity>
                          <Text style={{ fontSize: 16, fontFamily: 'Inter_900Black', color: (row as any)[key] > 0 ? color : '#CBD5E1', width: 28, textAlign: 'center' }}>{(row as any)[key]}</Text>
                          <TouchableOpacity onPress={() => updateRow(i, key, Math.min(row.assigned, (row as any)[key]+1))} style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
                            <Plus size={12} color={C.text.secondary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                  {hasD && (
                    <TextInput style={{ backgroundColor: 'white', borderRadius: 10, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, height: 38, fontSize: 12, fontFamily: 'Inter_400Regular', color: C.text.primary, marginTop: 10 }}
                      placeholder="Notes on condition…" placeholderTextColor={C.text.muted}
                      value={row.notes} onChangeText={v => updateRow(i, 'notes', v)} />
                  )}
                </View>
              );
            })}

            {/* Summary */}
            <View style={{ backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, flexDirection: 'row', justifyContent: 'space-around' }}>
              {[{l:'Recovered',v:recovery.reduce((s,r)=>s+r.recovered,0),c:C.pass},{l:'Damaged',v:recovery.reduce((s,r)=>s+r.damaged,0),c:C.warn},{l:'Not Found',v:recovery.reduce((s,r)=>s+r.missing,0),c:C.fail}].map(({l,v,c}) => (
                <View key={l} style={{ alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontFamily: 'Inter_900Black', color: c }}>{v}</Text>
                  <Text style={{ fontSize: 10, color: C.text.muted, marginTop: 2 }}>{l}</Text>
                </View>
              ))}
            </View>

            <PhotoStrip />
            <TextInput style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary, minHeight: 80, textAlignVertical: 'top' }}
              placeholder="General completion notes…" placeholderTextColor={C.text.muted} multiline value={notes} onChangeText={setNotes} />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setModal(null)} style={{ flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: 'Inter_600SemiBold', color: C.text.secondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleVerifyComplete} disabled={acting || photos.length === 0}
                style={{ flex: 2, height: 50, borderRadius: 12, backgroundColor: C.pass, alignItems: 'center', justifyContent: 'center', opacity: (acting || photos.length === 0) ? 0.5 : 1, flexDirection: 'row', gap: 8 }}>
                {acting ? <ActivityIndicator color="white" /> : (
                  <><ClipboardCheck size={16} color="white" /><Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 14 }}>Confirm & Complete</Text></>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Complete Modal (Delivery/SetUp) */}
      <Modal visible={modal === 'complete'} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ backgroundColor: 'white', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>Complete Task</Text>
            <TouchableOpacity onPress={() => setModal(null)}><X size={20} color={C.text.muted} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
            <PhotoStrip />
            <TextInput style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary, minHeight: 80, textAlignVertical: 'top' }}
              placeholder="Final notes…" placeholderTextColor={C.text.muted} multiline value={notes} onChangeText={setNotes} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => setModal(null)} style={{ flex: 1, height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: 'Inter_600SemiBold', color: C.text.secondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleComplete} disabled={acting || photos.length === 0}
                style={{ flex: 2, height: 50, borderRadius: 12, backgroundColor: C.pass, alignItems: 'center', justifyContent: 'center', opacity: (acting || photos.length === 0) ? 0.5 : 1 }}>
                {acting ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 14 }}>Confirm Complete</Text>}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
