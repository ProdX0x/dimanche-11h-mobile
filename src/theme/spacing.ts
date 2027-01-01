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
  /** La vague sur grand écran : globe à gauche, le reste à droite. */
  maxWideWidth: 1280,
  screenPadding: 18,
  /** Barre d'onglets Material 3 d'Android (hors barre de navigation du système), posée PAR-DESSUS les écrans. */
  androidTabBarHeight: 80,
  /** Barre d'onglets d'iOS, hors marge du bas. */
  iosTabBarHeight: 49,
} as const;

/** Raël et le symbole, en haut des écrans. */
export const emblems = {
  /** Hauteur sur l'accueil, de part et d'autre du « 11H ». */
  homeHeight: 52,
  /** Hauteur en haut des autres onglets (un peu plus petits). */
  tabHeight: 40,
  /** Proportions de la photo de Raël (400 × 287). */
  raelAspect: 400 / 287,
  /** Le symbole, carré, paraît plus grand : on le réduit pour équilibrer les deux. */
  symbolRatio: 0.9,
  /** Défilement (pt) au bout duquel les emblèmes ont disparu. */
  fadeDistance: 70,
  /** Taille atteinte juste avant de disparaître. */
  minScale: 0.85,
} as const;
