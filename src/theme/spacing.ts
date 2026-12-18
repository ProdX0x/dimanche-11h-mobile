/** Échelle d'espacement (multiples de 4), la même partout. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Rayons des coins : la forme des cartes, boutons et pastilles. */
export const radius = {
  sm: 10,
  md: 14,
  lg: 16,
  card: 22,
  pill: 999,
} as const;

/** Tailles minimales des zones touchables (recommandations Apple et Android). */
export const touch = {
  min: 44,
  button: 48,
} as const;

/** Largeur maximale du contenu (tablettes). */
export const layout = {
  maxContentWidth: 640,
  screenPadding: 18,
} as const;
