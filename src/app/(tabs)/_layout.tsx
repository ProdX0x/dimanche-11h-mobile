import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabIconName } from '@/components/TabIcon';
import { colors, fonts } from '@/theme';

const TAB_BAR_HEIGHT = 62;

const TABS: { name: string; icon: TabIconName }[] = [
  { name: 'index', icon: 'japan' },
  { name: 'live', icon: 'live' },
  { name: 'my-contact', icon: 'myContact' },
  { name: 'world', icon: 'world' },
  { name: 'settings', icon: 'settings' },
];

export default function TabsLayout() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const titles: Record<TabIconName, string> = {
    japan: t('tabs.japan'),
    live: t('tabs.live'),
    myContact: t('tabs.myContact'),
    world: t('tabs.world'),
    settings: t('tabs.settings'),
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.goldLight,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.cardBorder,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map(({ name, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title: titles[icon], tabBarIcon: ({ color }) => <TabIcon name={icon} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
