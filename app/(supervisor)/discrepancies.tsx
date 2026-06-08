import { View, Text, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/constants/colours';

export default function DiscrepanciesScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ backgroundColor: 'white', paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Text style={{ fontSize: 18, fontFamily: 'Inter_900Black', color: C.text.primary }}>{title}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center', paddingTop: 60 }}>
        <Text style={{ fontSize: 13, color: C.text.muted, fontFamily: 'Inter_400Regular', textAlign: 'center' }}>Full Discrepancies screen coming soon</Text>
      </ScrollView>
    </View>
  );
}
