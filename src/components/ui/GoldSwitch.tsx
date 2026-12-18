import * as Haptics from 'expo-haptics';
import { Platform, Switch } from 'react-native';

import { colors } from '@/theme';

export interface GoldSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
  testID?: string;
}

/**
 * Interrupteur NATIF (UISwitch sur iOS, avec l'effet Liquid Glass d'iOS 26 ;
 * Material 3 sur Android), teinté à l'or de l'app.
 */
export function GoldSwitch({ value, onValueChange, accessibilityLabel, testID }: GoldSwitchProps) {
  return (
    <Switch
      testID={testID}
      value={value}
      accessibilityLabel={accessibilityLabel}
      onValueChange={(next) => {
        void Haptics.selectionAsync();
        onValueChange(next);
      }}
      trackColor={{ false: colors.switchOff, true: colors.gold }}
      thumbColor={Platform.OS === 'android' ? (value ? colors.white : colors.mapDot) : undefined}
      ios_backgroundColor={colors.switchOff}
    />
  );
}
