import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Shield, Bell, Settings, Plus, ArrowLeft } from 'lucide-react-native';
import { C } from '@/constants/colours';

interface Props {
  title: string; subtitle?: string; children: React.ReactNode;
  role?: 'supervisor' | 'worker';
  showBack?: boolean; showSettings?: boolean; showAdd?: boolean;
  onAdd?: () => void; userName?: string;
}

export function AppShell({ title, subtitle, children, role, showBack, showSettings, showAdd, onAdd, userName }: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View className="flex-1" style={{ backgroundColor: C.bg }}>
      {/* Header */}
      <View className="bg-white border-b border-line px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1">
            {showBack ? (
              <TouchableOpacity onPress={() => router.back()}
                className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                <ArrowLeft size={16} color={C.text.secondary} />
              </TouchableOpacity>
            ) : (
              <View className="w-8 h-8 rounded-lg items-center justify-center" style={{ backgroundColor: C.navy }}>
                <Shield size={14} color="white" />
              </View>
            )}
            <View className="flex-1">
              {subtitle && <Text className="text-[10px] text-text-muted">{subtitle}</Text>}
              <Text className="text-[15px] font-bold text-text-primary" numberOfLines={1}>{title}</Text>
            </View>
          </View>

          <View className="flex-row items-center gap-1.5">
            {showSettings && role === 'supervisor' && (
              <TouchableOpacity onPress={() => router.push('/supervisor/settings')}
                className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center">
                <Settings size={16} color={C.text.secondary} />
              </TouchableOpacity>
            )}
            <TouchableOpacity className="w-8 h-8 rounded-lg bg-slate-100 items-center justify-center relative">
              <Bell size={16} color={C.text.secondary} />
              <View className="absolute top-1 right-1 w-2 h-2 rounded-full border border-white" style={{ backgroundColor: C.fail }} />
            </TouchableOpacity>
            {showAdd && (
              <TouchableOpacity onPress={onAdd}
                className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-lg"
                style={{ backgroundColor: C.navy }}>
                <Plus size={14} color="white" />
                <Text className="text-white font-bold text-[12px]">New Task</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Content */}
      <View className="flex-1">
        {children}
      </View>
    </View>
  );
}
