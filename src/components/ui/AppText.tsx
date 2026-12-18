import { Text, type TextProps, type TextStyle } from 'react-native';

import { type ColorName, type TypographyVariant, colors, typography } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorName;
  align?: TextStyle['textAlign'];
  uppercase?: boolean;
}

/** Le seul composant de texte de l'app : police, taille et couleur viennent du thème. */
export function AppText({ variant = 'body', color = 'ink', align, uppercase, style, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={1.6}
      // Coupure de lignes typographique : pas de mot orphelin en fin de paragraphe.
      lineBreakStrategyIOS="push-out"
      textBreakStrategy="balanced"
      style={[typography[variant], { color: colors[color], textAlign: align }, uppercase && { textTransform: 'uppercase' }, style]}
    />
  );
}
