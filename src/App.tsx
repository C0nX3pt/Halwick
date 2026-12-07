import '../global.css';
import { useEffect } from 'react';
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Shell } from '@/game/ui/Shell';

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [loaded, error] = useFonts({ Cinzel_700Bold, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#081127' }}>
      <SafeAreaProvider>
        <StatusBar style="light" hidden />
        <Shell />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
