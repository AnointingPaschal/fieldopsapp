import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Switch, RefreshControl, Modal, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, X, Phone, CheckCircle } from 'lucide-react-native';
import { fetchWorkers, updateWorkerAvailability } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

export default function WorkersScreen() {
  const insets = useSafeAreaInsets();
  const [workers, setWorkers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [modal,   setModal]   = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({ name:'', email:'', job_title:'', phone:'' });

  const load = useCallback(async () => {
    const w = await fetchWorkers();
    setWorkers(w); setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, []);

  const toggleAvail = async (id: string, val: boolean) => {
    setWorkers(p => p.map(w => w.id === id ? { ...w, available: val } : w));
    await updateWorkerAvailability(id, val);
  };

  const addWorker = async () => {
    if (!form.name || !form.email) { Alert.alert('Error', 'Name and email are required.'); return; }
    setSaving(true);
    const { data: authData, error: authErr } = await supabase.auth.admin.createUser({ email: form.email, password: 'Changeme123!', email_confirm: true });
    if (authErr || !authData.user) {
      const { error } = await supabase.from('profiles').insert({ name: form.name, job_title: form.job_title || null, phone: form.phone || null, role: 'worker', available: true });
      if (error) { Alert.alert('Error', error.message); setSaving(false); return; }
    } else {
      await supabase.from('profiles').upsert({ id: authData.user.id, name: form.name, job_title: form.job_title || null, phone: form.phone || null, role: 'worker', available: true });
    }
    setModal(false); setForm({ name:'', email:'', job_title:'', phone:'' });
    setSaving(false); load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Workers</Text>
        <TouchableOpacity onPress={() => setModal(true)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.navy, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Plus size={14} color="white" />
          <Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 80, borderRadius: 16 }} />) :
          workers.map(w => (
            <View key={w.id} style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 14 }}>{w.name.split(' ').map((n: string) => n[0]).join('').slice(0,2)}</Text>
                <View style={{ position: 'absolute', bottom: 0, right: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: w.available ? C.pass : '#94A3B8', borderWidth: 2, borderColor: 'white' }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{w.name}</Text>
                <Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>{w.job_title || 'Field Worker'}</Text>
                {w.phone && <Text style={{ fontSize: 11, color: C.sky, fontFamily: 'Inter_400Regular', marginTop: 2 }}>{w.phone}</Text>}
              </View>
              <Switch value={w.available} onValueChange={v => toggleAvail(w.id, v)} trackColor={{ false: '#CBD5E1', true: C.pass + '40' }} thumbColor={w.available ? C.pass : '#94A3B8'} />
            </View>
          ))
        }
      </ScrollView>

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ backgroundColor: 'white', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>Add Worker</Text>
            <TouchableOpacity onPress={() => setModal(false)}><X size={20} color={C.text.muted} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            {[{label:'Full Name *',key:'name',placeholder:'John Smith'},{label:'Email *',key:'email',placeholder:'john@email.com'},{label:'Job Title',key:'job_title',placeholder:'Field Technician'},{label:'Phone',key:'phone',placeholder:'+1 (403) 000-0000'}].map(({ label, key, placeholder }) => (
              <View key={key}>
                <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>{label}</Text>
                <TextInput style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }}
                  placeholder={placeholder} placeholderTextColor={C.text.muted}
                  value={(form as any)[key]} onChangeText={v => setForm(p => ({ ...p, [key]: v }))}
                  keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
                  autoCapitalize={key === 'email' ? 'none' : 'words'} />
              </View>
            ))}
            <TouchableOpacity onPress={addWorker} disabled={saving}
              style={{ backgroundColor: C.navy, borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center', marginTop: 8, opacity: saving ? 0.6 : 1 }}>
              {saving ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 }}>Add Worker</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
