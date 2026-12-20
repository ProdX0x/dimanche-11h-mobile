import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, gradients, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost' | 'link';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

/** Bouton doré (principal), en verre natif à contour doré (secondaire) ou simple lien souligné (discret). */
export function Button({ label, onPress, variant = 'primary', style, accessibilityHint, testID }: ButtonProps) {
  const primary = variant === 'primary';
  if (variant === 'link') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint={accessibilityHint}
        testID={testID}
        hitSlop={spacing.sm}
        onPress={() => {
          void Haptics.selectionAsync();
          onPress();
        }}
        style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}
      >
        <AppText variant="callout" color="goldLight" align="center" style={styles.linkText}>
          {label}
        </AppText>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      testID={testID}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [styles.base, !primary && styles.ghost, pressed && styles.pressed, style]}
    >
      {primary ? (
        <LinearGradient colors={gradients.button} style={[StyleSheet.absoluteFill, styles.fill]} />
      ) : (
        <GlassSurface interactive style={[StyleSheet.absoluteFill, styles.fill]} />
      )}
      <AppText variant="bodyStrong" color={primary ? 'onGold' : 'goldLight'} align="center">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touch.button,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: spacing.lg + spacing.xxs,
    paddingVertical: spacing.sm + spacing.xxs,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fill: { borderRadius: radius.md },
  ghost: { backgroundColor: colors.transparent },
  link: { minHeight: touch.min, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
  linkText: { textDecorationLine: 'underline', textDecorationColor: colors.gold },
  pressed: { opacity: 0.75 },
});
