import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator, Linking, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, X, Phone, Mail, MapPin, Pencil, Trash2, User } from 'lucide-react-native';
import { fetchContractors, createContractor, updateContractor, deleteContractor } from '@/lib/api';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

const BLANK = { name:'', address:'', contact_name:'', phone:'', email:'' };

export default function ContractorsScreen() {
  const insets = useSafeAreaInsets();
  const [contractors, setContractors] = useState<any[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [refresh,  setRefresh]  = useState(false);
  const [modal,    setModal]    = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [editing,  setEditing]  = useState<any>(null);
  const [form,     setForm]     = useState(BLANK);

  const load = useCallback(async () => {
    const c = await fetchContractors();
    setContractors(c); setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (c: any) => { setEditing(c); setForm({ name:c.name, address:c.address||'', contact_name:c.contact_name||'', phone:c.phone||'', email:c.email||'' }); setModal(true); };

  const save = async () => {
    if (!form.name) { Alert.alert('Error','Company name is required.'); return; }
    setSaving(true);
    if (editing) await updateContractor(editing.id, form);
    else await createContractor(form as any);
    setSaving(false); setModal(false); load();
  };

  const remove = (c: any) => {
    Alert.alert('Delete Contractor', `Remove ${c.name}?`, [
      { text: 'Cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteContractor(c.id); load(); } },
    ]);
  };

  const COLORS = ['#1D4ED8','#16A34A','#7C3AED','#D97706','#DC2626'];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Contractors</Text>
        <TouchableOpacity onPress={openAdd} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.navy, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Plus size={14} color="white" /><Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 120, borderRadius: 16 }} />) :
          contractors.map((c, i) => {
            const color = COLORS[i % COLORS.length];
            return (
              <View key={c.id} style={{ backgroundColor: 'white', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: color + '18', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color, fontFamily: 'Inter_900Black', fontSize: 20 }}>{c.name[0]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{c.name}</Text>
                    {c.address && <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 4 }}><MapPin size={12} color={C.text.muted} style={{ marginTop: 1 }} /><Text style={{ fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular', flex: 1 }}>{c.address}</Text></View>}
                    {c.contact_name && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}><User size={12} color={C.text.muted} /><Text style={{ fontSize: 12, color: C.text.muted }}>{c.contact_name}</Text></View>}
                    {c.phone && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}><Phone size={12} color={C.text.muted} /><Text style={{ fontSize: 12, color: C.text.muted }}>{c.phone}</Text></View>}
                    {c.email && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}><Mail size={12} color={C.text.muted} /><Text style={{ fontSize: 12, color: C.text.muted }}>{c.email}</Text></View>}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {c.phone && <TouchableOpacity onPress={() => Linking.openURL(`tel:${c.phone}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}><Phone size={12} color={C.sky} /><Text style={{ fontSize: 11, color: C.sky, fontFamily: 'Inter_600SemiBold' }}>Call</Text></TouchableOpacity>}
                  {c.email && <TouchableOpacity onPress={() => Linking.openURL(`mailto:${c.email}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 }}><Mail size={12} color={C.pass} /><Text style={{ fontSize: 11, color: C.pass, fontFamily: 'Inter_600SemiBold' }}>Email</Text></TouchableOpacity>}
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity onPress={() => openEdit(c)} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}><Pencil size={14} color={C.text.secondary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => remove(c)} style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={14} color={C.fail} /></TouchableOpacity>
                </View>
              </View>
            );
          })
        }
      </ScrollView>

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ backgroundColor: 'white', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{editing ? 'Edit Contractor' : 'Add Contractor'}</Text>
            <TouchableOpacity onPress={() => setModal(false)}><X size={20} color={C.text.muted} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            {[{label:'Company Name *',key:'name',placeholder:'ATCO'},
              {label:'Address',key:'address',placeholder:'201 17th Ave NE, Calgary'},
              {label:'Contact Person',key:'contact_name',placeholder:'Greg Linden'},
              {label:'Phone',key:'phone',placeholder:'+1 (403) 000-0000'},
              {label:'Email',key:'email',placeholder:'contact@company.com'}
            ].map(({ label, key, placeholder }) => (
              <View key={key}>
                <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>{label}</Text>
                <TextInput style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }}
                  placeholder={placeholder} placeholderTextColor={C.text.muted}
                  value={(form as any)[key]} onChangeText={v => setForm(p => ({ ...p, [key]: v }))}
                  keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
                  autoCapitalize={key === 'email' ? 'none' : 'words'} />
              </View>
            ))}
            <TouchableOpacity onPress={save} disabled={saving}
              style={{ backgroundColor: C.navy, borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center', marginTop: 8, opacity: saving ? 0.6 : 1 }}>
              {saving ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 }}>{editing ? 'Save Changes' : 'Add Contractor'}</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
