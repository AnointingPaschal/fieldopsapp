import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Key, Mail, User, CheckCircle, AlertCircle, Send, Eye, EyeOff, Zap, Globe, Save, Building2, Phone, MapPin, ImagePlus, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { fetchSettings, saveSettings, fetchCurrentUser, uploadCompanyLogo } from '@/lib/api';
import type { Profile } from '@/types';

type Provider = 'mailjet' | 'gmail';
type Tab = 'company' | 'email';

function SecretField({ label, hint, placeholder, value, onChange }: any) {
  const [show, setShow] = useState(false);
  return (
    <View className="mb-4">
      <Text className="text-[12px] font-bold text-slate-700 mb-1">{label}</Text>
      {hint && <Text className="text-[11px] text-slate-500 mb-1.5">{hint}</Text>}
      <View className="relative justify-center">
        <View className="absolute left-3.5 z-10"><Key size={16} color="#94a3b8" /></View>
        <TextInput
          className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-10 py-3 text-[13px] font-mono text-slate-900"
          placeholder={placeholder} placeholderTextColor="#94a3b8"
          value={value} onChangeText={onChange} secureTextEntry={!show} autoCapitalize="none"
        />
        <TouchableOpacity className="absolute right-3.5 z-10 p-1" onPress={() => setShow(!show)}>
          {show ? <EyeOff size={16} color="#94a3b8" /> : <Eye size={16} color="#94a3b8" />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Field({ label, icon: Icon = Mail, keyboardType = 'default', hint, placeholder, value, onChange, multiline = false }: any) {
  return (
    <View className="mb-4">
      <Text className="text-[12px] font-bold text-slate-700 mb-1">{label}</Text>
      {hint && <Text className="text-[11px] text-slate-500 mb-1.5">{hint}</Text>}
      <View className="relative justify-center">
        <View className={`absolute left-3.5 z-10 ${multiline ? 'top-3.5' : ''}`}><Icon size={16} color="#94a3b8" /></View>
        <TextInput
          className={`bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-[13px] text-slate-900 ${multiline ? 'min-h-[80px]' : ''}`}
          placeholder={placeholder} placeholderTextColor="#94a3b8"
          value={value} onChangeText={onChange} keyboardType={keyboardType}
          multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'}
        />
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const [user, setUser] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>('company');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [provider, setProvider] = useState<Provider>('mailjet');
  const [uploading, setUploading] = useState(false);

  const [mj, setMj] = useState({ api_key: '', secret_key: '', from_email: 'admin@company.com', from_name: 'Company' });
  const [gm, setGm] = useState({ email: '', app_password: '', from_name: 'Company' });
  const [co, setCo] = useState({
    company_name: 'Alberta Safety Control', company_tagline: 'Field Operations Management',
    company_address: '', company_phone: '', company_email: 'admin@albertasafetycontrol.com',
    company_website: 'www.albertasafetycontrol.com', company_logo_url: '',
  });

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      // Circuit Breaker: Force stop loading after 3.5 seconds
      const timer = setTimeout(() => {
        if (isMounted) setLoading(false);
      }, 3500);

      try {
        const u = await fetchCurrentUser();
        if (isMounted) setUser(u);
        const s = await fetchSettings([
          'active_email_provider', 'mailjet_api_key', 'mailjet_secret_key', 'mailjet_from_email', 'mailjet_from_name',
          'gmail_email', 'gmail_app_password', 'gmail_from_name', 'company_name', 'company_tagline', 'company_address', 
          'company_phone', 'company_email', 'company_website', 'company_logo_url'
        ]);
        
        if (!isMounted) return;
        if (s.active_email_provider) setProvider(s.active_email_provider as Provider);
        setMj({ api_key: s.mailjet_api_key || '', secret_key: s.mailjet_secret_key || '', from_email: s.mailjet_from_email || '', from_name: s.mailjet_from_name || '' });
        setGm({ email: s.gmail_email || '', app_password: s.gmail_app_password || '', from_name: s.gmail_from_name || '' });
        setCo(p => ({
          ...p,
          company_name: s.company_name || p.company_name,
          company_tagline: s.company_tagline || p.company_tagline,
          company_address: s.company_address || '',
          company_phone: s.company_phone || '',
          company_email: s.company_email || p.company_email,
          company_website: s.company_website || p.company_website,
          company_logo_url: s.company_logo_url || '',
        }));
      } catch (e) {
        console.warn("Error fetching settings:", e);
      } finally {
        clearTimeout(timer);
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const { error } = await saveSettings({
      active_email_provider: provider,
      mailjet_api_key: mj.api_key, mailjet_secret_key: mj.secret_key,
      mailjet_from_email: mj.from_email, mailjet_from_name: mj.from_name,
      gmail_email: gm.email, gmail_app_password: gm.app_password, gmail_from_name: gm.from_name,
      ...co,
    });
    setSaving(false);
    if (error) { showToast('Failed to save.', false); return; }
    showToast('Settings saved successfully!');
  };

  const handleLogoUpload = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true, aspect: [1, 1], quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setUploading(true);
        const url = await uploadCompanyLogo({ uri: result.assets[0].uri, name: 'logo.jpg', type: 'image/jpeg' } as any);
        setUploading(false);
        if (url) { setCo(p => ({ ...p, company_logo_url: url })); showToast('Logo uploaded!'); } 
        else { showToast('Logo upload failed.', false); }
      }
    } catch (e) {
      setUploading(false);
      showToast('Error selecting image.', false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView className="flex-1 bg-slate-50 px-4 pt-6 pb-24">
        <View className="mb-6">
          <Text className="text-[22px] font-bold text-slate-900">Settings</Text>
          <Text className="text-[13px] text-slate-500">Company profile and email integration</Text>
        </View>

        <View className="flex-row gap-2 mb-6">
          <TouchableOpacity onPress={() => setTab('company')} className={`px-4 py-2 rounded-full ${tab === 'company' ? 'bg-navy' : 'bg-slate-200'}`}>
            <Text className={`text-[13px] font-bold ${tab === 'company' ? 'text-white' : 'text-slate-600'}`}>Company Info</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('email')} className={`px-4 py-2 rounded-full ${tab === 'email' ? 'bg-navy' : 'bg-slate-200'}`}>
            <Text className={`text-[13px] font-bold ${tab === 'email' ? 'text-white' : 'text-slate-600'}`}>Email Provider</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#0A192F" />
            <Text className="text-slate-500 mt-4 text-[13px]">Loading settings...</Text>
          </View>
        ) : (
          <>
            {tab === 'company' && (
              <View className="space-y-4 mb-10">
                <View className="bg-white rounded-2xl p-4 border border-slate-200 mb-4">
                  <Text className="text-[12px] font-bold text-slate-700 mb-2">Company Logo</Text>
                  <View className="flex-row items-center gap-4 mb-6">
                    <TouchableOpacity onPress={handleLogoUpload} disabled={uploading} className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 items-center justify-center overflow-hidden">
                      {co.company_logo_url ? (
                        <Image source={{ uri: co.company_logo_url }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
                      ) : (
                        <View className="items-center">
                          {uploading ? <ActivityIndicator color="#0A192F" /> : <ImagePlus size={24} color="#94a3b8" />}
                        </View>
                      )}
                    </TouchableOpacity>
                    <View className="flex-1 space-y-2">
                      <TouchableOpacity onPress={handleLogoUpload} className="bg-slate-100 py-2 rounded-lg items-center">
                        <Text className="text-[12px] font-bold text-slate-700">Change Logo</Text>
                      </TouchableOpacity>
                      {!!co.company_logo_url && (
                        <TouchableOpacity onPress={() => setCo(p => ({...p, company_logo_url: ''}))} className="py-2 items-center">
                          <Text className="text-[12px] font-bold text-red-500">Remove</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  <Field label="Company Name" icon={Building2} value={co.company_name} onChange={(v: string) => setCo(p => ({...p, company_name: v}))} />
                  <Field label="Tagline" icon={Globe} value={co.company_tagline} onChange={(v: string) => setCo(p => ({...p, company_tagline: v}))} />
                  <Field label="Email Address" icon={Mail} keyboardType="email-address" value={co.company_email} onChange={(v: string) => setCo(p => ({...p, company_email: v}))} />
                  <Field label="Phone Number" icon={Phone} keyboardType="phone-pad" value={co.company_phone} onChange={(v: string) => setCo(p => ({...p, company_phone: v}))} />
                  <Field label="Website" icon={Globe} keyboardType="url" value={co.company_website} onChange={(v: string) => setCo(p => ({...p, company_website: v}))} />
                  <Field label="Address" icon={MapPin} multiline={true} value={co.company_address} onChange={(v: string) => setCo(p => ({...p, company_address: v}))} />
                </View>
                <TouchableOpacity onPress={handleSave} disabled={saving} className="bg-navy rounded-xl py-4 flex-row items-center justify-center opacity-100 disabled:opacity-50">
                  {saving ? <ActivityIndicator color="white" /> : <><Save size={18} color="white" /><Text className="text-white font-bold text-[15px] ml-2">Save Company Info</Text></>}
                </TouchableOpacity>
              </View>
            )}

            {tab === 'email' && (
              <View className="space-y-4 mb-10">
                <View className="bg-white rounded-2xl p-4 border border-slate-200 mb-4">
                  <Text className="font-bold text-[15px] text-slate-900 mb-4">Active Email Provider</Text>
                  <TouchableOpacity onPress={() => setProvider('mailjet')} className={`p-4 rounded-xl border-2 mb-3 ${provider === 'mailjet' ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'}`}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className={`w-10 h-10 rounded-xl items-center justify-center ${provider === 'mailjet' ? 'bg-blue-600' : 'bg-slate-100'}`}><Zap size={20} color={provider === 'mailjet' ? 'white' : '#64748b'} /></View>
                        <View><Text className={`font-bold text-[14px] ${provider === 'mailjet' ? 'text-blue-900' : 'text-slate-900'}`}>Mailjet</Text><Text className="text-[12px] text-slate-500">Transactional API</Text></View>
                      </View>
                      {provider === 'mailjet' && <CheckCircle size={20} color="#2563eb" />}
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setProvider('gmail')} className={`p-4 rounded-xl border-2 ${provider === 'gmail' ? 'border-red-600 bg-red-50' : 'border-slate-200 bg-white'}`}>
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-3">
                        <View className={`w-10 h-10 rounded-xl items-center justify-center ${provider === 'gmail' ? 'bg-red-600' : 'bg-slate-100'}`}><Mail size={20} color={provider === 'gmail' ? 'white' : '#64748b'} /></View>
                        <View><Text className={`font-bold text-[14px] ${provider === 'gmail' ? 'text-red-900' : 'text-slate-900'}`}>Gmail SMTP</Text><Text className="text-[12px] text-slate-500">Google Account</Text></View>
                      </View>
                      {provider === 'gmail' && <CheckCircle size={20} color="#dc2626" />}
                    </View>
                  </TouchableOpacity>
                </View>

                {provider === 'mailjet' && (
                  <View className="bg-white rounded-2xl p-4 border border-slate-200 mb-4">
                    <SecretField label="API Key (Public)" value={mj.api_key} onChange={(v: string) => setMj(p => ({...p, api_key: v}))} />
                    <SecretField label="Secret Key" value={mj.secret_key} onChange={(v: string) => setMj(p => ({...p, secret_key: v}))} />
                    <Field label="From Email" icon={Mail} value={mj.from_email} onChange={(v: string) => setMj(p => ({...p, from_email: v}))} />
                    <Field label="From Name" icon={User} value={mj.from_name} onChange={(v: string) => setMj(p => ({...p, from_name: v}))} />
                  </View>
                )}

                {provider === 'gmail' && (
                  <View className="bg-white rounded-2xl p-4 border border-slate-200 mb-4">
                    <Field label="Gmail Address" icon={Mail} value={gm.email} onChange={(v: string) => setGm(p => ({...p, email: v}))} />
                    <SecretField label="App Password" value={gm.app_password} onChange={(v: string) => setGm(p => ({...p, app_password: v}))} />
                    <Field label="Display Name" icon={User} value={gm.from_name} onChange={(v: string) => setGm(p => ({...p, from_name: v}))} />
                  </View>
                )}

                <TouchableOpacity onPress={handleSave} disabled={saving} className="bg-navy rounded-xl py-4 flex-row items-center justify-center mb-4 opacity-100 disabled:opacity-50">
                  {saving ? <ActivityIndicator color="white" /> : <><Save size={18} color="white" /><Text className="text-white font-bold text-[15px] ml-2">Save Email Settings</Text></>}
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {toast && (
        <View style={{ position: 'absolute', bottom: 40, left: 20, right: 20, alignItems: 'center', zIndex: 100 }}>
          <View className={`flex-row items-center gap-2 px-5 py-3 rounded-full shadow-lg ${toast.ok ? 'bg-green-600' : 'bg-red-600'}`}>
            {toast.ok ? <CheckCircle size={16} color="white" /> : <AlertCircle size={16} color="white" />}
            <Text className="text-white font-bold text-[13px]">{toast.msg}</Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
