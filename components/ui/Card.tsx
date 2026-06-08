import React from 'react';
import { View, ViewProps } from 'react-native';

interface Props extends ViewProps { children: React.ReactNode; }

export function Card({ children, style, ...props }: Props) {
  return (
    <View className="bg-white rounded-2xl border border-line shadow-sm" style={style} {...props}>
      {children}
    </View>
  );
}

export function CardSm({ children, style, ...props }: Props) {
  return (
    <View className="bg-white rounded-xl border border-line shadow-sm p-3" style={style} {...props}>
      {children}
    </View>
  );
}
