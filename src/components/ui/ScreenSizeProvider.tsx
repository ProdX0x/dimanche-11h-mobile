import { type ReactNode, createContext, useContext, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { type ScreenSize, screenSize } from '@/theme';

const PHONE: ScreenSize = { large: false, scale: 1, columns: 1 };
const ScreenSizeContext = createContext<ScreenSize>(PHONE);

/** Taille de l'affichage (téléphone, tablette, ordinateur), connue de tous les composants. */
export const useScreenSize = (): ScreenSize => useContext(ScreenSizeContext);

export function ScreenSizeProvider({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const { large, scale, columns } = screenSize(width, height);
  const size = useMemo(() => ({ large, scale, columns }), [large, scale, columns]);
  return <ScreenSizeContext.Provider value={size}>{children}</ScreenSizeContext.Provider>;
}

/** Contenu aux proportions fixes (l'image à partager) : jamais agrandi avec l'écran. */
export function FixedSize({ children }: { children: ReactNode }) {
  return <ScreenSizeContext.Provider value={PHONE}>{children}</ScreenSizeContext.Provider>;
}
