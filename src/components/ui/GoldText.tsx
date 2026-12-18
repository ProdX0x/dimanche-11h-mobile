import MaskedViewBase, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import type { ComponentType } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View } from 'react-native';

import { gradients } from '@/theme';
import { AppText, type AppTextProps } from './AppText';

// Les types de masked-view sont encore écrits pour React 18 (classe) : on les adapte à React 19.
const MaskedView = MaskedViewBase as unknown as ComponentType<MaskedViewProps>;

/** Texte en dégradé doré (les heures). */
export function GoldText({ style, ...rest }: Omit<AppTextProps, 'color'>) {
  // Le navigateur ne gère pas le masque : or uni.
  if (Platform.OS === 'web') return <AppText {...rest} color="goldLight" style={[styles.tabular, style]} />;
  const text = <AppText {...rest} style={[styles.tabular, style]} />;
  return (
    <MaskedView maskElement={text} accessible accessibilityLabel={typeof rest.children === 'string' ? rest.children : undefined}>
      <View>
        <AppText {...rest} style={[styles.tabular, style, styles.hidden]} />
        <LinearGradient colors={gradients.gold} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
      </View>
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  hidden: { opacity: 0 },
});
