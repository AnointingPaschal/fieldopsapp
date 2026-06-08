import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, ViewStyle } from 'react-native';
import { C } from '@/constants/colours';

interface Props {
  label?: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'navy'|'sky'|'ghost'|'danger'|'brand';
  style?: ViewStyle; children?: React.ReactNode;
}

const VARIANTS = {
  navy:   { bg: C.navy,  text: '#fff' },
  sky:    { bg: C.sky,   text: '#fff' },
  ghost:  { bg: '#fff',  text: C.text.secondary },
  danger: { bg: C.fail,  text: '#fff' },
  brand:  { bg: C.brand, text: '#fff' },
};

export function Button({ label, onPress, loading, disabled, variant = 'navy', style, children }: Props) {
  const v = VARIANTS[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      className="flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl"
      style={[{ backgroundColor: v.bg, opacity: (disabled || loading) ? 0.5 : 1, borderWidth: variant === 'ghost' ? 1 : 0, borderColor: C.line }, style]}>
      {loading
        ? <ActivityIndicator color={v.text} size="small" />
        : children || <Text className="font-bold text-[14px]" style={{ color: v.text }}>{label}</Text>}
    </TouchableOpacity>
  );
}
