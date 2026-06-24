import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { History, Package, RefreshCw, Wrench, Trash2, Plus, X, Save, CheckCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { fetchTasks, fetchCurrentUser, fetchReportSchedule, saveReportSchedule, fetchSettings, saveSettings } from '@/lib/api';
import type { Task, Profile } from '@/types';

// Hardcoded to prevent "undefined" crashes from missing type imports
const STATUS_META: Record<string, { bg: string; text: string }> = {
  'Pending': { bg: '#fef9c3', text: '#ca8a04' },
  'In Progress': { bg: '#dbeafe', text: '#2563eb' },
  'Completed': { bg: '#dcfce3', text: '#16a34a' },
  'Cancelled': { bg: '#fee2e2', text: '#dc2626' }
};

const TYPE_META: Record<string, { color: string }> = {
  'Delivery': { color: '#3b82f6' },
  'Pick Up': { color: '#f59e0b' },
  'Set Up': { color: '#8b5cf6' },
  'Tear Down': { color: '#ef4444' }
};

const taskIcon: Record<string, any> = { 'Delivery': Package, 'Pick Up': RefreshCw, 'Set Up': Wrench, 'Tear Down': Trash2 };

export default function HistoryScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [user, setUser] = useState<Profile | null>(null);
  const [tab, setTab] = useState<'tasks' | 'reports'>('tasks');
  const [loading, setLoading] = useState(true);

  const [schedule, setSchedule] = useState<any>(null);
  const [freqVal, setFreqVal] = useState(1);
  const [freqUnit, setFreqUnit] = useState<'hours'|'days'|'weeks'>('weeks');
  const [enabled, setEnabled] = useState(true);
  const [emails, setEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [pdfEnabled, setPdfEnabled] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setLoading(true);
      const timer = setTimeout(() => {
        if (isMounted) setLoading(false);
      }, 3500);

      try {
        const [t, u, sched] = await Promise.all([ fetchTasks(), fetchCurrentUser(), fetchReportSchedule() ]);
        if (!isMounted) return;
        setTasks(t || []); 
        setUser(u);
        if (sched) {
          setSchedule(sched);
          setFreqVal(sched.frequency_value || 1);
          setFreqUnit(sched.frequency_unit || 'weeks');
          setEnabled(sched.enabled);
          setEmails(sched.recipients || []);
        }
        const pdfSetting = await fetchSettings(['send_pdf_attachment']);
        if (isMounted && pdfSetting) setPdfEnabled(pdfSetting.send_pdf_attachment !== 'false');
      } catch (err) {
        console.warn("Error loading history:", err);
      } finally {
        clearTimeout(timer);
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => { isMounted = false; };
  }, []);

  const completed = tasks.filter(t => t?.status === 'Completed');

  const addEmail = () => {
    const e = newEmail.trim().toLowerCase();
    if (!e || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || emails.includes(e)) return;
    setEmails(p => [...p, e]);
    setNewEmail('');
  };

  const saveSchedule = async () => {
    if (!user) return;
    setSaving(true);
    await saveSettings({ send_pdf_attachment: pdfEnabled ? 'true' : 'false' });
    const { error } = await saveReportSchedule({
      frequency_value: freqVal, frequency_unit: freqUnit, recipients: emails, enabled, created_by: user.id,
    });
    setSaving(false);
    if (error) Alert.alert("Error", "Failed to save schedule");
    else Alert.alert("Success", "Schedule Saved");
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView className="flex-1 bg-slate-50 px-4 pt-6 pb-24">
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="text-[22px] font-bold text-slate-900">History & Reports</Text>
            <Text className="text-[13px] text-slate-500">Task log and scheduled reports</Text>
          </View>
        </View>

        <View className="flex-row gap-2 mb-6">
          <TouchableOpacity onPress={() => setTab('tasks')} className={`px-4 py-2 rounded-full ${tab === 'tasks' ? 'bg-navy' : 'bg-slate-200'}`}>
            <Text className={`text-[13px] font-bold ${tab === 'tasks' ? 'text-white' : 'text-slate-600'}`}>All Tasks</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTab('reports')} className={`px-4 py-2 rounded-full ${tab === 'reports' ? 'bg-navy' : 'bg-slate-200'}`}>
            <Text className={`text-[13px] font-bold ${tab === 'reports' ? 'text-white' : 'text-slate-600'}`}>Report Schedule</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View className="items-center justify-center py-20">
            <ActivityIndicator size="large" color="#0A192F" />
            <Text className="text-slate-500 mt-4 text-[13px]">Loading history...</Text>
          </View>
        ) : (
          <>
            {tab === 'tasks' && (
              <View className="bg-white rounded-2xl border border-slate-200 overflow-hidden mb-10">
                {tasks.length === 0 ? (
                  <View className="items-center justify-center py-12">
                    <History size={24} color="#94a3b8" className="mb-3" />
                    <Text className="text-[14px] font-bold text-slate-600">No tasks yet</Text>
                  </View>
                ) : (
                  tasks.map((task, index) => {
                    if (!task) return null;
                    const sm = STATUS_META[task.status] || STATUS_META['Pending'];
                    const tm = TYPE_META[task.type] || TYPE_META['Delivery'];
                    const Icon = taskIcon[task.type] || Package;
                    return (
                      <TouchableOpacity key={task.id || index} onPress={() => router.push(`/supervisor/tasks/${task.id}`)} className={`flex-row items-center p-4 ${index !== tasks.length - 1 ? 'border-b border-slate-100' : ''}`}>
                        <View className="w-10 h-10 rounded-xl items-center justify-center mr-3" style={{ backgroundColor: (tm?.color || '#3b82f6') + '18' }}>
                          <Icon size={18} color={tm?.color || '#3b82f6'} />
                        </View>
                        <View className="flex-1">
                          <View className="flex-row items-center flex-wrap gap-2 mb-1">
                            <Text className="font-bold text-[14px] text-slate-900">{task.contractor?.name || 'No contractor'}</Text>
                            <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: sm?.bg || '#fef9c3' }}>
                              <Text className="text-[10px] font-bold" style={{ color: sm?.text || '#ca8a04' }}>{task.status || 'Pending'}</Text>
                            </View>
                          </View>
                          <Text className="text-[12px] text-slate-500">{task.type || 'Delivery'}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            )}

            {tab === 'reports' && (
              <View className="space-y-4 mb-10">
                <View className="bg-white rounded-2xl border border-slate-200 p-4 mb-4">
                  <View className="flex-row items-center justify-between mb-5">
                    <Text className="font-bold text-[15px] text-slate-900">Configure Schedule</Text>
                    <TouchableOpacity onPress={() => setEnabled(!enabled)} className={`w-12 h-7 rounded-full p-1 justify-center ${enabled ? 'bg-green-500 items-end' : 'bg-slate-200 items-start'}`}>
                      <View className="w-5 h-5 bg-white rounded-full shadow-sm" />
                    </TouchableOpacity>
                  </View>

                  <View className="mb-5">
                    <Text className="text-[12px] font-bold text-slate-700 mb-2">Send report every</Text>
                    <View className="flex-row items-center gap-2">
                      <TextInput value={freqVal.toString()} onChangeText={t => setFreqVal(Math.max(1, parseInt(t) || 1))} keyboardType="numeric" className="bg-slate-50 border border-slate-200 rounded-xl w-16 h-12 text-center font-black text-[16px] text-slate-900" />
                      <View className="flex-1 flex-row gap-1">
                        {(['hours', 'days', 'weeks'] as const).map(u => (
                          <TouchableOpacity key={u} onPress={() => setFreqUnit(u)} className={`flex-1 py-3 rounded-xl border ${freqUnit === u ? 'bg-navy border-navy' : 'bg-white border-slate-200'} items-center`}>
                            <Text className={`text-[12px] font-bold ${freqUnit === u ? 'text-white' : 'text-slate-600'}`}>{u.charAt(0).toUpperCase() + u.slice(1)}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </View>

                  <View className="mb-5">
                    <Text className="text-[12px] font-bold text-slate-700 mb-2">Recipients</Text>
                    {emails.length > 0 && (
                      <View className="flex-row flex-wrap gap-2 mb-3">
                        {emails.map(email => (
                          <View key={email} className="flex-row items-center bg-slate-100 border border-slate-200 rounded-lg px-3 py-2 gap-2">
                            <Text className="text-[12px] font-bold text-slate-700">{email}</Text>
                            <TouchableOpacity onPress={() => setEmails(p => p.filter(e => e !== email))}><X size={14} color="#ef4444" /></TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}
                    <View className="flex-row gap-2">
                      <TextInput value={newEmail} onChangeText={setNewEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[13px]" />
                      <TouchableOpacity onPress={addEmail} className="bg-navy rounded-xl px-4 justify-center items-center"><Plus size={16} color="white" /></TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity onPress={saveSchedule} disabled={saving || emails.length === 0} className="bg-navy rounded-xl py-4 flex-row items-center justify-center opacity-100 disabled:opacity-50">
                    {saving ? <ActivityIndicator color="white" /> : <><Save size={18} color="white" /><Text className="text-white font-bold text-[14px] ml-2">Save Schedule</Text></>}
                  </TouchableOpacity>
                </View>

                <View className="flex-row gap-2">
                  <View className="flex-1 bg-white border border-slate-200 rounded-2xl p-4 items-center">
                    <Text className="text-[24px] font-black text-sky-600">{tasks.length}</Text>
                    <Text className="text-[11px] font-bold text-slate-500 mt-1">Total Tasks</Text>
                  </View>
                  <View className="flex-1 bg-white border border-slate-200 rounded-2xl p-4 items-center">
                    <Text className="text-[24px] font-black text-green-600">{completed.length}</Text>
                    <Text className="text-[11px] font-bold text-slate-500 mt-1">Completed</Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
