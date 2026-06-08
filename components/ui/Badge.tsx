import React from 'react';
import { View, Text } from 'react-native';
import { C } from '@/constants/colours';

interface Props { status: string; size?: 'sm' | 'md'; }

export function StatusBadge({ status, size = 'sm' }: Props) {
  const meta = (C.status as any)[status] || C.status.Pending;
  return (
    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full"
      style={{ backgroundColor: meta.bg }}>
      <View className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.dot }} />
      <Text className="text-[11px] font-bold" style={{ color: meta.text }}>{status}</Text>
    </View>
  );
}

export function TypeBadge({ type }: { type: string }) {
  const meta = (C.type as any)[type] || C.type.Delivery;
  return (
    <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: meta.bg }}>
      <Text className="text-[11px] font-bold" style={{ color: meta.color }}>{type}</Text>
    </View>
  );
}
