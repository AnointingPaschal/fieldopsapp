import React from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { CheckCircle, AlertCircle } from 'lucide-react-native';
import { C } from '@/constants/colours';

interface Props { msg: string; ok: boolean; }

export function Toast({ msg, ok }: Props) {
  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutDown}
      className="absolute bottom-28 self-center flex-row items-center gap-2 px-4 py-3 rounded-2xl shadow-lg"
      style={{ backgroundColor: ok ? C.pass : C.fail, zIndex: 999 }}>
      {ok
        ? <CheckCircle size={16} color="white" />
        : <AlertCircle size={16} color="white" />}
      <Text className="text-white font-semibold text-[13px]">{msg}</Text>
    </Animated.View>
  );
}
