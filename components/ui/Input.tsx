import React, { useState } from 'react';
import { View, TextInput, TextInputProps, Text, TouchableOpacity } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { C } from '@/constants/colours';

interface Props extends TextInputProps {
  label?: string; icon?: React.ReactNode; error?: string; secret?: boolean;
}

export function Input({ label, icon, error, secret, style, ...props }: Props) {
  const [showSecret, setShowSecret] = useState(false);
  return (
    <View className="mb-3">
      {label && <Text className="text-[11px] font-bold text-text-muted uppercase tracking-wider mb-1.5">{label}</Text>}
      <View className="flex-row items-center bg-white border border-line rounded-xl px-3.5 h-12" style={{ borderColor: error ? C.fail : C.line }}>
        {icon && <View className="mr-2">{icon}</View>}
        <TextInput
          className="flex-1 text-text-primary text-[14px]"
          placeholderTextColor={C.text.muted}
          secureTextEntry={secret && !showSecret}
          style={[{ fontFamily: 'Inter_400Regular' }, style as any]}
          {...props}
        />
        {secret && (
          <TouchableOpacity onPress={() => setShowSecret(s => !s)}>
            {showSecret ? <EyeOff size={16} color={C.text.muted} /> : <Eye size={16} color={C.text.muted} />}
          </TouchableOpacity>
        )}
      </View>
      {error && <Text className="text-fail text-[11px] mt-1">{error}</Text>}
    </View>
  );
}
