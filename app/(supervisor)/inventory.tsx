import { useEffect, useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator, Image, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Plus, X, Camera, Package, Pencil, Trash2 } from 'lucide-react-native';
import { fetchInventory, addInventoryItem, updateInventoryItem, deleteInventoryItem, uploadInventoryImage } from '@/lib/api';
import { Skeleton } from '@/components/ui/Skeleton';
import { C } from '@/constants/colours';

const BLANK = { name:'', category:'', total_stock:'', available_stock:'', unit:'pcs', barcode:'' };

export default function InventoryScreen() {
  const insets = useSafeAreaInsets();
  const [items,   setItems]   = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [modal,   setModal]   = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form,    setForm]    = useState(BLANK);
  const [imgUri,  setImgUri]  = useState<string | null>(null);

  const load = useCallback(async () => {
    const i = await fetchInventory();
    setItems(i); setLoading(false); setRefresh(false);
  }, []);
  useEffect(() => { load(); }, []);

  const openAdd  = () => { setEditing(null); setForm(BLANK); setImgUri(null); setModal(true); };
  const openEdit = (item: any) => { setEditing(item); setForm({ name:item.name, category:item.category||'', total_stock:String(item.total_stock), available_stock:String(item.available_stock), unit:item.unit, barcode:item.barcode||'' }); setImgUri(item.image_url||null); setModal(true); };

  const pickImage = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1,1], quality: 0.7 });
    if (!r.canceled) setImgUri(r.assets[0].uri);
  };

  const save = async () => {
    if (!form.name) { Alert.alert('Error', 'Name is required.'); return; }
    setSaving(true);
    const payload = { name: form.name, category: form.category||'General', total_stock: parseInt(form.total_stock)||0, available_stock: parseInt(form.available_stock)||0, unit: form.unit||'pcs', barcode: form.barcode||null };
    if (editing) {
      let imageUrl = editing.image_url;
      if (imgUri && imgUri !== editing.image_url) imageUrl = await uploadInventoryImage(imgUri, editing.id);
      await updateInventoryItem(editing.id, { ...payload, image_url: imageUrl });
    } else {
      const { data, error } = await addInventoryItem(payload as any);
      if (!error && data && imgUri) await updateInventoryItem(data.id, { image_url: await uploadInventoryImage(imgUri, data.id) || null });
    }
    setSaving(false); setModal(false); load();
  };

  const remove = (item: any) => Alert.alert('Delete Item', `Remove ${item.name}?`, [{ text: 'Cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { await deleteInventoryItem(item.id); load(); } }]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>Inventory</Text>
        <TouchableOpacity onPress={openAdd} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.navy, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 }}>
          <Plus size={14} color="white" /><Text style={{ color: 'white', fontSize: 12, fontFamily: 'Inter_700Bold' }}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} tintColor={C.sky} />}>
        {loading ? [1,2,3].map(i => <Skeleton key={i} style={{ height: 80, borderRadius: 14 }} />) :
          items.map(item => {
            const pct   = item.total_stock > 0 ? item.available_stock / item.total_stock : 0;
            const color = pct < 0.2 ? C.fail : pct < 0.4 ? C.warn : C.pass;
            return (
              <View key={item.id} style={{ backgroundColor: 'white', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {item.image_url ? <Image source={{ uri: item.image_url }} style={{ width: 44, height: 44 }} /> : <Package size={20} color={C.text.muted} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontFamily: 'Inter_600SemiBold', color: C.text.primary }}>{item.name}</Text>
                  <Text style={{ fontSize: 11, color: C.text.muted, marginTop: 2 }}>{item.category}</Text>
                  <View style={{ height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
                    <View style={{ height: 4, backgroundColor: color, borderRadius: 2, width: `${pct*100}%` }} />
                  </View>
                  <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color, marginTop: 3 }}>{item.available_stock} / {item.total_stock} {item.unit}</Text>
                </View>
                <View style={{ gap: 6 }}>
                  <TouchableOpacity onPress={() => openEdit(item)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}><Pencil size={13} color={C.text.secondary} /></TouchableOpacity>
                  <TouchableOpacity onPress={() => remove(item)} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={13} color={C.fail} /></TouchableOpacity>
                </View>
              </View>
            );
          })
        }
      </ScrollView>

      <Modal visible={modal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <View style={{ backgroundColor: 'white', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, fontFamily: 'Inter_700Bold', color: C.text.primary }}>{editing ? 'Edit Item' : 'Add Item'}</Text>
            <TouchableOpacity onPress={() => setModal(false)}><X size={20} color={C.text.muted} /></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <TouchableOpacity onPress={pickImage} style={{ width: 100, height: 100, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: C.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', alignSelf: 'center' }}>
              {imgUri ? <Image source={{ uri: imgUri }} style={{ width: 100, height: 100 }} /> : <><Camera size={24} color={C.text.muted} /><Text style={{ fontSize: 11, color: C.text.muted, marginTop: 4 }}>Add Photo</Text></>}
            </TouchableOpacity>
            {[{label:'Item Name *',key:'name',placeholder:'Long Barricade'},{label:'Category',key:'category',placeholder:'Traffic Control'},{label:'Total Stock',key:'total_stock',placeholder:'100'},{label:'Available Stock',key:'available_stock',placeholder:'80'},{label:'Unit',key:'unit',placeholder:'pcs'}].map(({ label, key, placeholder }) => (
              <View key={key}>
                <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>{label}</Text>
                <TextInput style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }}
                  placeholder={placeholder} placeholderTextColor={C.text.muted}
                  value={(form as any)[key]} onChangeText={v => setForm(p => ({ ...p, [key]: v }))}
                  keyboardType={['total_stock','available_stock'].includes(key) ? 'number-pad' : 'default'} />
              </View>
            ))}
            <TouchableOpacity onPress={save} disabled={saving}
              style={{ backgroundColor: C.navy, borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center', marginTop: 8, opacity: saving ? 0.6 : 1 }}>
              {saving ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 }}>{editing ? 'Save Changes' : 'Add Item'}</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
