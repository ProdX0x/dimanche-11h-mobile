import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useScreenSize } from '@/components/ui/ScreenSizeProvider';
import { emblems } from '@/theme';

export interface SkyEmblemsProps {
  /** Hauteur commune de la photo de Raël et du symbole, sur téléphone (agrandie sur grand écran). */
  height: number;
  /**
   * Défilement de l'écran : au scroll, les emblèmes s'estompent, rétrécissent un peu puis
   * disparaissent ; ils reviennent quand on remonte en haut de la page.
   */
  scrollY?: Animated.Value;
  style?: StyleProp<ViewStyle>;
}

/** Raël (à gauche) et le symbole (à droite), flottant dans le ciel, même hauteur, même axe. */
export function SkyEmblems({ height: phoneHeight, scrollY, style }: SkyEmblemsProps) {
  const { scale } = useScreenSize();
  const height = phoneHeight * scale;
  const { t } = useTranslation();
  const fade = scrollY
    ? {
        opacity: scrollY.interpolate({ inputRange: [0, emblems.fadeDistance], outputRange: [1, 0], extrapolate: 'clamp' }),
        transform: [
          {
            scale: scrollY.interpolate({
              inputRange: [0, emblems.fadeDistance],
              outputRange: [1, emblems.minScale],
              extrapolate: 'clamp',
            }),
          },
        ],
      }
    : null;
  const symbolSize = height * emblems.symbolRatio;

  return (
    <View style={[styles.row, { height }, style]} pointerEvents="none">
      <Animated.View style={fade}>
        <Image
          source={require('@assets/images/rael-posture.png')}
          style={{ height, width: height * emblems.raelAspect }}
          contentFit="contain"
          accessibilityLabel={t('common.rael')}
        />
      </Animated.View>
      <Animated.View style={fade}>
        <Image
          source={require('@assets/images/symbole.png')}
          style={{ height: symbolSize, width: symbolSize }}
          contentFit="contain"
          accessible={false}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
