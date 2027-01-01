import type { TextStyle } from 'react-native';

/** Graisses de la police Jost, chargées au démarrage (voir src/app/_layout.tsx). */
export const fonts = {
  light: 'Jost_300Light',
  regular: 'Jost_400Regular',
  medium: 'Jost_500Medium',
  semiBold: 'Jost_600SemiBold',
} as const;

/** Styles de texte nommés. Les écrans n'utilisent que ceux-là. */
export const typography = {
  display: { fontFamily: fonts.regular, fontSize: 72, lineHeight: 76 },
  hero: { fontFamily: fonts.medium, fontSize: 64, lineHeight: 70 },
  /** Ville mise en avant sous le globe de La vague. */
  city: { fontFamily: fonts.regular, fontSize: 34, lineHeight: 40 },
  title: { fontFamily: fonts.light, fontSize: 30, lineHeight: 34, letterSpacing: 1.8 },
  heading: { fontFamily: fonts.regular, fontSize: 20, lineHeight: 26, letterSpacing: 0.8 },
  time: { fontFamily: fonts.medium, fontSize: 30, lineHeight: 34 },
  timeSmall: { fontFamily: fonts.medium, fontSize: 26, lineHeight: 30 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24 },
  callout: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  /** Seule exception sous 15 pt : le nom du pays dans les pastilles de ville. */
  micro: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, letterSpacing: 2 },
  tab: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
