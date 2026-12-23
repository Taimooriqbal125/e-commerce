import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';
import { Poppins_800ExtraBold } from '@expo-google-fonts/poppins/800ExtraBold';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { Provider, useDispatch, useSelector } from 'react-redux';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ToastProvider } from '@/components/ui/toast';
import { AppBootstrapProvider, useAppBootstrap } from '@/features/app/app-bootstrap';
import { restoreAuthSession, selectIsRestored } from '@/features/auth/auth-slice';
import { PushRegistrationGate } from '@/features/notifications/push-registration-gate';
import { store } from '@/store';

SplashScreen.preventAutoHideAsync();

function RootLayoutContent() {
  const colorScheme = useColorScheme();
  const dispatch = useDispatch();
  const { isLoading } = useAppBootstrap();
  const isRestored = useSelector(selectIsRestored);
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  useEffect(() => {
    dispatch(restoreAuthSession());
  }, [dispatch]);

  const isReady = !isLoading && isRestored && (fontsLoaded || Boolean(fontError));

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ToastProvider>
        <PushRegistrationGate ready={isReady} />
        <AnimatedSplashOverlay ready={isReady} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(onboarding)" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="customer" />
          <Stack.Screen name="admin" />
          <Stack.Screen name="rider" />
          <Stack.Screen name="super-admin" />
        </Stack>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <AppBootstrapProvider>
        <RootLayoutContent />
      </AppBootstrapProvider>
    </Provider>
  );
}
