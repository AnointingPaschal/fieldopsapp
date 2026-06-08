import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mail, Lock, Shield } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { C } from '@/constants/colours';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  const handleLogin = async () => {
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true); setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) { setError(err.message); setLoading(false); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setError('Login failed.'); setLoading(false); return; }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single();
    setLoading(false);
    if (profile?.role === 'supervisor') router.replace('/(supervisor)/dashboard');
    else router.replace('/(worker)/dashboard');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ flex: 1, backgroundColor: C.bg }}>

          {/* Top navy brand strip */}
          <View style={{ backgroundColor: C.navy, paddingTop: insets.top + 40, paddingBottom: 40, paddingHorizontal: 32, alignItems: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Shield size={32} color="white" />
            </View>
            <Text style={{ color: C.brand, fontSize: 26, fontFamily: 'Inter_900Black', letterSpacing: -0.5 }}>Alberta</Text>
            <Text style={{ color: 'white', fontSize: 22, fontFamily: 'Inter_900Black', letterSpacing: -0.5 }}>Safety Control</Text>
            <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 6 }}>
              Oilfield Safety Specialists
            </Text>
            <View style={{ marginTop: 16, paddingHorizontal: 14, paddingVertical: 5, backgroundColor: 'rgba(212,86,10,0.2)', borderRadius: 20 }}>
              <Text style={{ color: C.brand, fontSize: 11, fontFamily: 'Inter_700Bold', textTransform: 'uppercase', letterSpacing: 1 }}>
                FieldOps
              </Text>
            </View>
          </View>

          {/* Form */}
          <View style={{ flex: 1, padding: 24, paddingTop: 32 }}>
            <Text style={{ fontSize: 20, fontFamily: 'Inter_900Black', color: C.text.primary, marginBottom: 6 }}>
              Sign In
            </Text>
            <Text style={{ fontSize: 13, color: C.text.muted, fontFamily: 'Inter_400Regular', marginBottom: 28 }}>
              Sign in to access your field operations dashboard
            </Text>

            {/* Email */}
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>Email Address</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, marginBottom: 14 }}>
              <Mail size={16} color={C.text.muted} style={{ marginRight: 10 }} />
              <TextInput
                style={{ flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }}
                placeholder="your@email.com"
                placeholderTextColor={C.text.muted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            {/* Password */}
            <Text style={{ fontSize: 11, fontFamily: 'Inter_700Bold', color: C.text.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>Password</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 48, marginBottom: 20 }}>
              <Lock size={16} color={C.text.muted} style={{ marginRight: 10 }} />
              <TextInput
                style={{ flex: 1, fontSize: 14, fontFamily: 'Inter_400Regular', color: C.text.primary }}
                placeholder="••••••••"
                placeholderTextColor={C.text.muted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />
            </View>

            {error ? (
              <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, padding: 12, marginBottom: 16 }}>
                <Text style={{ color: C.fail, fontSize: 13, fontFamily: 'Inter_500Medium' }}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
              style={{ backgroundColor: C.navy, borderRadius: 12, height: 50, alignItems: 'center', justifyContent: 'center', opacity: loading ? 0.7 : 1 }}>
              {loading
                ? <ActivityIndicator color="white" />
                : <Text style={{ color: 'white', fontSize: 15, fontFamily: 'Inter_700Bold' }}>Sign In</Text>}
            </TouchableOpacity>

            <Text style={{ textAlign: 'center', marginTop: 24, fontSize: 12, color: C.text.muted, fontFamily: 'Inter_400Regular' }}>
              Alberta Safety Control — FieldOps v1.0
            </Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
