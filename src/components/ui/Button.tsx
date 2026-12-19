import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, gradients, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
}

/** Bouton doré (principal) ou en verre natif à contour doré (secondaire). */
export function Button({ label, onPress, variant = 'primary', style, accessibilityHint, testID }: ButtonProps) {
  const primary = variant === 'primary';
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
  pressed: { opacity: 0.75 },
});
