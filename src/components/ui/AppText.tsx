import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { type ColorName, type TypographyVariant, colors, typography } from '@/theme';
import { useScreenSize } from './ScreenSizeProvider';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorName;
  align?: TextStyle['textAlign'];
  uppercase?: boolean;
}

/** Sur tablette et ordinateur, tailles et interlignes grandissent ensemble. */
function enlarge(style: TextStyle, scale: number): TextStyle {
  const { fontSize, lineHeight, letterSpacing } = style;
  return {
    ...(fontSize ? { fontSize: fontSize * scale } : null),
    ...(lineHeight ? { lineHeight: lineHeight * scale } : null),
    ...(letterSpacing ? { letterSpacing: letterSpacing * scale } : null),
  };
}

/** Le seul composant de texte de l'app : police, taille et couleur viennent du thème. */
export function AppText({ variant = 'body', color = 'ink', align, uppercase, style, ...rest }: AppTextProps) {
  const { scale } = useScreenSize();
  const own = [typography[variant], { color: colors[color], textAlign: align }, uppercase && styles.uppercase, style];
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      // Coupure de lignes typographique : pas de mot orphelin en fin de paragraphe.
      lineBreakStrategyIOS="push-out"
      textBreakStrategy="balanced"
      style={scale === 1 ? own : [own, enlarge(StyleSheet.flatten(own) ?? {}, scale)]}
    />
  );
}

const styles = StyleSheet.create({ uppercase: { textTransform: 'uppercase' } });
