import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';

import { colors, gradients, motion, radius } from '@/theme';

export interface GoldSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel: string;
}

const WIDTH = 54;
const HEIGHT = 32;
const KNOB = 24;
const TRAVEL = WIDTH - KNOB - 8;

/** Interrupteur doré, identique sur iPhone et Android. */
export function GoldSwitch({ value, onValueChange, accessibilityLabel }: GoldSwitchProps) {
  const progress = useState(() => new Animated.Value(value ? 1 : 0))[0];
  useEffect(() => {
    Animated.timing(progress, { toValue: value ? 1 : 0, duration: motion.fast, useNativeDriver: true }).start();
  }, [value, progress]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => {
        void Haptics.selectionAsync();
        onValueChange(!value);
      }}
      style={styles.track}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: progress }]}>
        <LinearGradient colors={gradients.button} style={[StyleSheet.absoluteFill, styles.fill]} />
      </Animated.View>
      <Animated.View
        style={[
          styles.knob,
          { backgroundColor: value ? colors.white : colors.mapDot },
          { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }) }] },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: WIDTH,
    height: HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.switchOff,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    justifyContent: 'center',
    paddingHorizontal: 3,
    overflow: 'hidden',
  },
  fill: { borderRadius: radius.pill },
  knob: { width: KNOB, height: KNOB, borderRadius: KNOB / 2 },
});
