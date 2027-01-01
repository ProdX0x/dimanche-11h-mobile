import MaskedViewBase, { type MaskedViewProps } from '@react-native-masked-view/masked-view';
import type { ComponentType } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View } from 'react-native';

import { gradients, typography } from '@/theme';
import { AppText, type AppTextProps } from './AppText';
import { useScreenSize } from './ScreenSizeProvider';

// Les types de masked-view sont encore écrits pour React 18 (classe) : on les adapte à React 19.
const MaskedView = MaskedViewBase as unknown as ComponentType<MaskedViewProps>;

/**
 * Marge invisible autour des chiffres, en part de la taille de police. Les chiffres de Jost
 * dépassent la hauteur de ligne : sans elle, le masque doré coupe le haut des chiffres.
 */
const OVERSHOOT = 0.18;

/** Texte en dégradé doré (les heures). Seul composant pour toutes les grandes heures de l'app. */
export function GoldText({ style, variant = 'body', ...rest }: Omit<AppTextProps, 'color'>) {
  const { scale } = useScreenSize();
  // Le navigateur ne gère pas le masque : or uni.
  if (Platform.OS === 'web') return <AppText {...rest} variant={variant} color="goldLight" style={[styles.tabular, style]} />;

  const fontSize = StyleSheet.flatten([typography[variant], style])?.fontSize ?? 16;
  const pad = Math.ceil(fontSize * scale * OVERSHOOT);
  // Le masque et le dégradé débordent de `pad` en haut et en bas ; la marge négative rend
  // au texte exactement sa place d'origine dans la mise en page.
  const textStyle = [styles.tabular, style, { paddingVertical: pad }];
  const text = <AppText {...rest} variant={variant} style={textStyle} />;
  return (
    <MaskedView
      maskElement={text}
      style={{ marginVertical: -pad }}
      accessible
      accessibilityLabel={typeof rest.children === 'string' ? rest.children : undefined}
    >
      <View>
        <AppText {...rest} variant={variant} style={[textStyle, styles.hidden]} />
        <LinearGradient colors={gradients.gold} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
      </View>
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  tabular: { fontVariant: ['tabular-nums'] },
  hidden: { opacity: 0 },
});
