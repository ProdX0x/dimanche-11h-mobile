import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Dimensions, Platform } from 'react-native';

import { LARGE_SCREEN } from '@/theme';

/**
 * Le téléphone reste en portrait (app.json) ; la tablette Android tourne librement.
 * iPad et Mac : déjà réglé dans l'app par UISupportedInterfaceOrientations~ipad.
 */
export function useTabletRotation(): void {
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const { width, height } = Dimensions.get('screen');
    if (Math.min(width, height) >= LARGE_SCREEN) void ScreenOrientation.unlockAsync();
  }, []);
}
