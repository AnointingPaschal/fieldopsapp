import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_900Black } from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../global.css';

// We DO NOT prevent auto-hide anymore. Let the system clear it naturally.

export default function RootLayout() {
  // We request the fonts, but we won't wait for them to finish
  useFonts({ 
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_900Black 
  });

  useEffect(() => {
    // Force the splash screen to hide instantly when the app opens
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Notice there is no "if (!fontsLoaded) return null;" here anymore. 
  // The app renders instantly no matter what.

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="auth/login" />
          <Stack.Screen name="(supervisor)" />
          <Stack.Screen name="(worker)" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
