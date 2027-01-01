import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

export interface ChipProps {
  label: string;
  sublabel?: string;
  selected?: boolean;
  /** Bordure dorée claire (la ville de Raël). */
  highlighted?: boolean;
  onPress?: () => void;
}

const STAR = 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z';

/** Pastille de ville : une étoile dorée quand elle est suivie. */
export function Chip({ label, sublabel, selected = false, highlighted = false, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      hitSlop={2}
      style={({ pressed }) => [styles.chip, highlighted && styles.highlighted, selected && styles.selected, pressed && styles.pressed]}
    >
      {selected && (
        <Svg width={14} height={14} viewBox="0 0 24 24" accessible={false}>
          <Path d={STAR} fill={colors.gold} />
        </Svg>
      )}
      <AppText variant="callout" style={styles.label}>
        {label}
      </AppText>
      {sublabel ? (
        <AppText variant="micro" color="muted" style={styles.sublabel}>
          {sublabel}
        </AppText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // maxWidth : une ville au nom long (« Lubumbashi Congo-Kinshasa ») reste dans l'écran ;
  // seul le pays, s'il le faut, passe sur deux lignes à côté de la ville.
  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + spacing.xxs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.chipBorder,
    backgroundColor: colors.chip,
  },
  label: { flexShrink: 0, maxWidth: '100%' },
  sublabel: { flexShrink: 1 },
  highlighted: { borderColor: colors.goldLight },
  selected: { borderColor: colors.gold, backgroundColor: colors.goldSoft },
  pressed: { opacity: 0.7 },
});
