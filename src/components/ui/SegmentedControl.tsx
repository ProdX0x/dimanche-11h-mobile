import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, gradients, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

export interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={styles.segment}
          >
            {active && <LinearGradient colors={gradients.segmentActive} style={[StyleSheet.absoluteFill, styles.active]} />}
            <AppText variant="callout" color={active ? 'ink' : 'muted'} align="center">
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.xs + spacing.xxs,
    padding: spacing.xs + 1,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.segment,
  },
  segment: {
    flex: 1,
    minHeight: touch.min,
    borderRadius: radius.md - 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs + spacing.xxs,
    overflow: 'hidden',
  },
  active: { borderRadius: radius.md - 2 },
});
