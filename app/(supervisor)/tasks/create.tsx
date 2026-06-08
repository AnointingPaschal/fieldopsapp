import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Check, CheckCircle, Minus, Plus, Package, RefreshCw, Wrench, Trash2, Building2 } from 'lucide-react-native';
import { fetchWorkers, fetchContractors, fetchInventory, fetchDeployedTasks, createTask, fetchCurrentUser } from '@/lib/api';
import { C } from '@/constants/colours';
import { Input } from '@/components/ui/Input';

const TYPES = [
  { id: 'Delivery',   desc: 'Deliver equipment to site',  icon: Package,  color: '#1D4ED8', bg: '#EFF6FF' },
  { id: 'Pick Up',    desc: 'Collect deployed items back', icon: RefreshCw,color: '#D97706', bg: '#FFFBEB' },
  { id: 'Set Up',     desc: 'Install equipment on site',   icon: Wrench,   color: '#16A34A', bg: '#F0FDF4' },
  { id: 'Tear Down',  desc: 'Dismantle and remove items',  icon: Trash2,   color: '#DC2626', bg: '#FEF2F2' },
] as const;

const isPickup = (t: string) => t === 'Pick Up' || t === 'Tear Down';

export default function CreateTask() {
  const insets = useSafeAreaInsets();
  const [step,          setStep]         = useState(1);
  const [type,          setType]         = useState('');
  const [workerIds,     setWorkerIds]    = useState<string[]>([]);
  const [contractorId,  setContractorId] = useState('');
  const [qty,           setQty]          = useState<Record<string,number>>({});
  const [notes,         setNotes]        = useState('');
  const [selectedTask,  setSelectedTask] = useState<any>(null);
  const [saving,        setSaving]       = useState(false);
  const [loading,       setLoading]      = useState(true);

  const [allWorkers,     setAllWorkers]     = useState<any[]>([]);
  const [allContractors, setAllContractors] = useState<any[]>([]);
  const [allInventory,   setAllInventory]   = useState<any[]>([]);
  const [deployedTasks,  setDeployedTasks]  = useState<any[]>([]);
  const [currentUser,    setCurrentUser]    = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [w, c, inv, dt, u] = await Promise.all([fetchWorkers(), fetchContractors(), fetchInventory(), fetchDeployedTasks(), fetchCurrentUser()]);
      setAllWorkers(w); setAllContractors(c); setAllInventory(inv); setDeployedTasks(dt); setCurrentUser(u);
      setLoading(false);
    };
    load();
  }, []);

  const maxSteps = isPickup(type) ? 4 : 5;
  const steps    = isPickup(type) ? ['Type','Workers','Select Task','Review'] : ['Type','Workers','Contractor','Items','Review'];

  const canNext = () => {
    if (step === 1) return !!type;
    if (step === 2) return workerIds.length > 0;
    if (step === 3 && isPickup(type)) return !!selectedTask;
    if (step === 3 && !isPickup(type)) return !!contractorId;
    if (step === 4 && !isPickup(type)) return Object.values(qty).some(q => q > 0);
    return true;
  };

  const submit = async () => {
    if (!currentUser) return;
    setSaving(true);
    const items = isPickup(type)
      ? (selectedTask?.items || []).map(({ item, quantity }: any) => ({ item_id: item.id, quantity }))
      : Object.entries(qty).filter(([,q]) => q > 0).map(([item_id, quantity]) => ({ item_id, quantity }));
    const { error } = await createTask({
      type, contractor_id: isPickup(type) ? selectedTask?.contractor_id : contractorId,
      rental_start: new Date().toISOString(), rental_end: new Date(Date.now() + 86400000 * 7).toISOString(),
      supervisor_notes: notes || undefined, created_by: currentUser.id, workerIds, items,
    });
    setSaving(false);
    if (error) { Alert.alert('Error', 'Failed to create task.'); return; }
    router.back();
  };

  const contractor = allContractors.find(c => c.id === contractorId);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Header */}
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TouchableOpacity onPress={() => step > 1 ? setStep(s => s-1) : router.back()} style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}>
          <ArrowLeft size={16} color={C.text.secondary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>Create Task</Text>
          <Text style={{ fontSize: 11, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>Step {step} of {maxSteps} — {steps[step-1]}</Text>
        </View>
      </View>

      {/* Progress */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: 'white', gap: 4 }}>
        {steps.map((label, i) => {
          const n = i+1; const done = n < step; const on = n === step;
          return (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.pass : on ? C.sky : '#F1F5F9', borderWidth: 2, borderColor: done ? C.pass : on ? C.sky : C.line }}>
                {done ? <Check size={12} color="white" /> : <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: on ? 'white' : C.text.muted }}>{n}</Text>}
              </View>
              {i < steps.length - 1 && <View style={{ flex: 1, height: 2, backgroundColor: done ? C.pass : C.line, marginHorizontal: 4 }} />}
            </View>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>

        {/* Step 1: Type */}
        {step === 1 && (
          <View style={{ gap: 12 }}>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 4 }}>Select Task Type</Text>
            {TYPES.map(({ id, desc, icon: Icon, color, bg }) => {
              const sel = type === id;
              return (
                <TouchableOpacity key={id} onPress={() => setType(id)} activeOpacity={0.8}
                  style={{ backgroundColor: sel ? bg : 'white', borderRadius: 14, padding: 16, borderWidth: 2, borderColor: sel ? color : C.line, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: sel ? color : bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={20} color={sel ? 'white' : color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontFamily: 'Inter_700Bold', color: sel ? color : C.text.primary }}>{id}</Text>
                    <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{desc}</Text>
                  </View>
                  {sel && <Check size={18} color={color} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Step 2: Workers */}
        {step === 2 && (
          <View>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 16 }}>Assign Workers</Text>
            {loading ? <ActivityIndicator color={C.sky} /> : allWorkers.map(w => {
              const sel = workerIds.includes(w.id);
              return (
                <TouchableOpacity key={w.id} onPress={() => w.available && setWorkerIds(p => p.includes(w.id) ? p.filter(id => id !== w.id) : [...p, w.id])}
                  disabled={!w.available}
                  style={{ backgroundColor: 'white', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: sel ? C.sky : C.line, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: w.available ? 1 : 0.4 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 13 }}>{w.name.split(' ').map((n: string) => n[0]).join('').slice(0,2)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{w.name}</Text>
                    <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{w.job_title} · {w.available ? '🟢 Available' : '🔴 Unavailable'}</Text>
                  </View>
                  <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: sel ? C.sky : C.line, backgroundColor: sel ? C.sky : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {sel && <Check size={12} color="white" />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Step 3A: Select deployed task (Pickup/Teardown) */}
        {step === 3 && isPickup(type) && (
          <View>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 4 }}>Items Still Out in Field</Text>
            <Text style={{ fontSize: 13, color: C.text.muted, fontFamily: 'Inter_400Regular', marginBottom: 16 }}>Select a task to {type === 'Pick Up' ? 'collect from' : 'tear down at'}.</Text>
            {deployedTasks.length === 0 ? (
              <View style={{ alignItems: 'center', padding: 40 }}>
                <Package size={36} color={C.text.muted} />
                <Text style={{ color: C.text.muted, marginTop: 12, fontFamily: 'Inter_600SemiBold' }}>No deployed items found</Text>
              </View>
            ) : deployedTasks.map(task => {
              const sel = selectedTask?.id === task.id;
              return (
                <TouchableOpacity key={task.id} onPress={() => setSelectedTask(sel ? null : task)} activeOpacity={0.85}
                  style={{ backgroundColor: 'white', borderRadius: 14, padding: 16, marginBottom: 10, borderWidth: 2, borderColor: sel ? C.sky : C.line }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{task.contractor?.name || 'No contractor'}</Text>
                      {task.contractor?.address && <Text style={{ fontSize: 12, color: C.text.muted, marginTop: 2 }}>{task.contractor.address}</Text>}
                      <Text style={{ fontSize: 11, color: C.text.muted, marginTop: 4 }}>Originally: {task.type} · {new Date(task.created_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                        {(task.items || []).slice(0,4).map(({ item, quantity }: any, i: number) => (
                          <View key={i} style={{ backgroundColor: '#F1F5F9', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                            <Text style={{ fontSize: 11, color: C.text.secondary, fontFamily: 'Inter_500Medium' }}>{item?.name} ×{quantity}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: sel ? C.sky : C.line, alignItems: 'center', justifyContent: 'center', marginLeft: 10 }}>
                      {sel && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.sky }} />}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Step 3B: Contractor (Delivery/SetUp) */}
        {step === 3 && !isPickup(type) && (
          <View>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 16 }}>Select Contractor</Text>
            {allContractors.map((c, i) => {
              const colors = ['#1D4ED8','#16A34A','#7C3AED'];
              const color  = colors[i % 3];
              const sel    = contractorId === c.id;
              return (
                <TouchableOpacity key={c.id} onPress={() => setContractorId(c.id)} activeOpacity={0.85}
                  style={{ backgroundColor: sel ? color + '10' : 'white', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 2, borderColor: sel ? color : C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: sel ? color : color + '20', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: sel ? 'white' : color, fontFamily: 'Inter_900Black', fontSize: 18 }}>{c.name[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: sel ? color : C.text.primary }}>{c.name}</Text>
                    {c.address && <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{c.address}</Text>}
                  </View>
                  {sel && <Check size={18} color={color} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Step 4: Items (Delivery/SetUp) */}
        {step === 4 && !isPickup(type) && (
          <View>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 16 }}>Select Items</Text>
            {allInventory.map(inv => {
              const q = qty[inv.id] || 0;
              return (
                <View key={inv.id} style={{ backgroundColor: q > 0 ? '#EFF6FF' : 'white', borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: q > 0 ? C.sky : C.line, flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{inv.name}</Text>
                    <Text style={{ fontSize: 12, color: C.text.muted }}>{inv.available_stock} of {inv.total_stock} available</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TouchableOpacity onPress={() => setQty(p => ({ ...p, [inv.id]: Math.max(0,(p[inv.id]||0)-1) }))} disabled={q===0}
                      style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', opacity: q===0?0.4:1 }}>
                      <Minus size={14} color={C.text.secondary} />
                    </TouchableOpacity>
                    <Text style={{ width: 24, textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 16, color: q>0?C.sky:C.text.muted }}>{q}</Text>
                    <TouchableOpacity onPress={() => setQty(p => ({ ...p, [inv.id]: Math.min(inv.available_stock,(p[inv.id]||0)+1) }))} disabled={q>=inv.available_stock}
                      style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', opacity: q>=inv.available_stock?0.4:1 }}>
                      <Plus size={14} color={C.text.secondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Review */}
        {step === maxSteps && (
          <View style={{ gap: 14 }}>
            <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Review & Confirm</Text>
            <View style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line, gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: C.text.muted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>Task Type</Text>
                <Text style={{ fontFamily: 'Inter_700Bold', color: C.text.primary, fontSize: 13 }}>{type}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: C.text.muted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>Workers</Text>
                <Text style={{ fontFamily: 'Inter_700Bold', color: C.text.primary, fontSize: 13 }}>{workerIds.length} assigned</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: C.text.muted, fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>Contractor</Text>
                <Text style={{ fontFamily: 'Inter_700Bold', color: C.text.primary, fontSize: 13 }}>{isPickup(type) ? selectedTask?.contractor?.name : contractor?.name || '—'}</Text>
              </View>
            </View>
            <Input label="Supervisor Notes (optional)" placeholder="Special instructions…" value={notes} onChangeText={setNotes} multiline numberOfLines={3} style={{ height: 80, textAlignVertical: 'top' }} />
          </View>
        )}
      </ScrollView>

      {/* Footer nav */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', padding: 16, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderTopColor: C.line, flexDirection: 'row', gap: 12 }}>
        <TouchableOpacity onPress={() => step > 1 ? setStep(s => s-1) : router.back()}
          style={{ flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: 'Inter_600SemiBold', color: C.text.secondary }}>{step > 1 ? 'Back' : 'Cancel'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={step < maxSteps ? () => setStep(s => s+1) : submit}
          disabled={!canNext() || saving}
          style={{ flex: 2, height: 48, borderRadius: 12, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center', opacity: (!canNext() || saving) ? 0.5 : 1, flexDirection: 'row', gap: 8 }}>
          {saving ? <ActivityIndicator color="white" /> : (
            <>
              <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 14 }}>{step < maxSteps ? 'Continue' : 'Confirm & Assign'}</Text>
              {step < maxSteps && <ArrowRight size={16} color="white" />}
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}
