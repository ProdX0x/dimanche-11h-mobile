import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { AndroidSymbol } from 'expo-symbols';

import { colors } from '@/theme';

type TabDefinition = {
  name: 'index' | 'live' | 'my-contact' | 'world' | 'settings';
  titleKey: 'tabs.japan' | 'tabs.live' | 'tabs.myContact' | 'tabs.world' | 'tabs.settings';
  /** Icône système iOS (SF Symbols) : contour, puis plein une fois l'onglet choisi. */
  sf: { default: SFSymbol; selected: SFSymbol };
  /** Icône système Android (Material Symbols). */
  md: AndroidSymbol;
};

const TABS: readonly TabDefinition[] = [
  { name: 'index', titleKey: 'tabs.japan', sf: { default: 'moon.stars', selected: 'moon.stars.fill' }, md: 'bedtime' },
  {
    name: 'live',
    titleKey: 'tabs.live',
    sf: { default: 'dot.radiowaves.left.and.right', selected: 'dot.radiowaves.left.and.right' },
    md: 'sensors',
  },
  { name: 'my-contact', titleKey: 'tabs.myContact', sf: { default: 'clock', selected: 'clock.fill' }, md: 'schedule' },
  { name: 'world', titleKey: 'tabs.world', sf: { default: 'globe', selected: 'globe' }, md: 'public' },
  { name: 'settings', titleKey: 'tabs.settings', sf: { default: 'gearshape', selected: 'gearshape.fill' }, md: 'settings' },
];

/**
 * Barre d'onglets NATIVE : UITabBar (Liquid Glass sur iOS 26, flou système avant)
 * et BottomNavigationView Material 3 sur Android. Aucun dessin en JavaScript.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <NativeTabs
      tintColor={colors.goldLight}
      iconColor={{ default: colors.muted, selected: colors.goldLight }}
      labelStyle={{ default: { color: colors.muted }, selected: { color: colors.goldLight } }}
      minimizeBehavior="onScrollDown"
      // Android (Material 3) : barre bleu nuit de l'app au lieu du gris système, pastille dorée
      // discrète sous l'onglet choisi, et les 5 noms toujours affichés comme sur iPhone.
      // iOS : surtout pas de fond, pour garder le Liquid Glass.
      {...(Platform.OS === 'android'
        ? { backgroundColor: colors.tabBar, indicatorColor: colors.goldSoft, labelVisibilityMode: 'labeled' as const }
        : {})}
    >
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name} contentStyle={{ backgroundColor: colors.background }}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{t(tab.titleKey)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
