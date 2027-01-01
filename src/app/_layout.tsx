import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import '@/i18n';

import { Jost_300Light, Jost_400Regular, Jost_500Medium, Jost_600SemiBold, useFonts } from '@expo-google-fonts/jost';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Opening } from '@/components/opening/Opening';
import { ScreenSizeProvider } from '@/components/ui';
import { useTabletRotation } from '@/hooks/useTabletRotation';
import { NotificationScheduler } from '@/services/NotificationScheduler';
import { useAppStats } from '@/services/stats';
import { SettingsProvider, useSettings } from '@/state/SettingsProvider';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync();
void SystemUI.setBackgroundColorAsync(colors.background);

const navigationTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.background, card: colors.tabBar, primary: colors.goldLight, text: colors.ink },
};

function AppShell() {
  const { ready } = useSettings();
  const [fontsLoaded, fontError] = useFonts({ Jost_300Light, Jost_400Regular, Jost_500Medium, Jost_600SemiBold });
  const loaded = ready && (fontsLoaded || !!fontError);
  useAppStats(ready);
  useTabletRotation();

  const [opening, setOpening] = useState(true);
  const [drawn, setDrawn] = useState(false);
  const [appShown, setAppShown] = useState(false);
  const buildApp = useCallback(() => setDrawn(true), []);
  const showApp = useCallback(() => setAppShown(true), []);
  const closeOpening = useCallback(() => setOpening(false), []);

  return (
    <View style={styles.root}>
      {loaded && drawn && (
        // Sous l'ouverture, l'app se prépare : invisible aussi pour les lecteurs d'écran.
        <View
          style={styles.root}
          onLayout={showApp}
          accessibilityElementsHidden={opening}
          importantForAccessibility={opening ? 'no-hide-descendants' : 'auto'}
        >
          <ThemeProvider value={navigationTheme}>
            <NotificationScheduler />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="meditation" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
              <Stack.Screen name="share" options={{ presentation: 'modal' }} />
              <Stack.Screen name="verification" />
            </Stack>
          </ThemeProvider>
        </View>
      )}
      <StatusBar style="light" />
      {opening && <Opening loaded={loaded} appShown={appShown} onDrawn={buildApp} onClosed={closeOpening} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SettingsProvider>
          <ScreenSizeProvider>
            <AppShell />
          </ScreenSizeProvider>
        </SettingsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
