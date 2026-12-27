import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SFSymbol } from 'sf-symbols-typescript';
import type { ImageSourcePropType } from 'react-native';

import { colors } from '@/theme';

type TabDefinition = {
  name: 'index' | 'live' | 'my-contact' | 'world' | 'settings';
  titleKey: 'tabs.japan' | 'tabs.live' | 'tabs.myContact' | 'tabs.world' | 'tabs.settings';
  /** Icône système iOS (SF Symbols) : contour, puis plein une fois l'onglet choisi. */
  sf: { default: SFSymbol; selected: SFSymbol };
  /**
   * Icône Android (Material Symbols) rendue d'avance en PNG (assets/tab-icons) : avec `md`,
   * Expo charge la police puis dessine l'icône en asynchrone, et la barre s'affichait sans icônes.
   */
  md: ImageSourcePropType;
};

const TABS: readonly TabDefinition[] = [
  {
    name: 'index',
    titleKey: 'tabs.japan',
    sf: { default: 'moon.stars', selected: 'moon.stars.fill' },
    md: require('../../../assets/tab-icons/bedtime.png'),
  },
  {
    name: 'live',
    titleKey: 'tabs.live',
    sf: { default: 'dot.radiowaves.left.and.right', selected: 'dot.radiowaves.left.and.right' },
    md: require('../../../assets/tab-icons/sensors.png'),
  },
  {
    name: 'my-contact',
    titleKey: 'tabs.myContact',
    sf: { default: 'clock', selected: 'clock.fill' },
    md: require('../../../assets/tab-icons/schedule.png'),
  },
  {
    name: 'world',
    titleKey: 'tabs.world',
    sf: { default: 'globe', selected: 'globe' },
    md: require('../../../assets/tab-icons/public.png'),
  },
  {
    name: 'settings',
    titleKey: 'tabs.settings',
    sf: { default: 'gearshape', selected: 'gearshape.fill' },
    md: require('../../../assets/tab-icons/settings.png'),
  },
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
      // Android : noms un peu plus petits (11 au lieu de 12), sinon « Le monde » est coupé
      // en « Le mon… » sur les téléphones étroits ou en texte agrandi (vu chez une testeuse).
      labelStyle={{
        default: { color: colors.muted, ...(Platform.OS === 'android' ? { fontSize: 11 } : {}) },
        selected: { color: colors.goldLight, ...(Platform.OS === 'android' ? { fontSize: 11 } : {}) },
      }}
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
          {Platform.OS === 'android' ? <NativeTabs.Trigger.Icon src={tab.md} /> : <NativeTabs.Trigger.Icon sf={tab.sf} />}
          <NativeTabs.Trigger.Label>{t(tab.titleKey)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
