/**
 * Palette de l'app : ciel bleu nuit, or et encre claire.
 * Toute couleur utilisée dans l'app vient d'ici : aucun code couleur en dur dans les écrans.
 */
export const colors = {
  // Fonds
  background: '#060d2b',
  backgroundRaised: '#0b1a4a',
  backgroundGlow: '#12235e',
  backgroundDeep: '#02040f',
  /** Ouverture : noir pur de la vidéo et de l'écran système (splash de app.json). */
  opening: '#000000',
  tabBar: '#050a22',
  field: 'rgba(8,16,48,0.8)',
  segment: 'rgba(8,16,48,0.7)',
  overlay: 'rgba(2,4,15,0.72)',
  switchOff: '#26305a',

  // Textes
  ink: '#f4f1ea',
  muted: '#a9b3d6',
  onGold: '#1a1405',

  // Or
  gold: '#e2b25c',
  goldLight: '#f6d58e',
  goldDark: '#b88536',
  goldGlow: 'rgba(246,213,142,0.45)',
  goldSoft: 'rgba(226,178,92,0.14)',

  // Cartes et traits
  card: 'rgba(20,34,84,0.55)',
  cardStrong: 'rgba(20,34,84,0.62)',
  cardBorder: 'rgba(226,178,92,0.32)',
  cardBorderStrong: 'rgba(226,178,92,0.45)',
  /** Teinte posée sur le verre natif (Liquid Glass / flou système) : bleu nuit léger. */
  glassTint: 'rgba(16,30,80,0.35)',
  /** Teinte du verre pendant un contact en cours. */
  glassTintLive: 'rgba(226,178,92,0.16)',
  /** Fond des surfaces de verre quand aucun effet natif n'existe (anciens appareils). */
  glassFallback: 'rgba(20,34,84,0.72)',
  divider: 'rgba(169,179,214,0.16)',
  chip: 'rgba(255,255,255,0.05)',
  chipBorder: 'rgba(169,179,214,0.28)',

  // États
  live: '#8fe3c8',
  onLive: '#06120e',

  // Carte du monde
  earthGlow: '#1c3a8f',
  earthLight: '#2a4fb0',
  earthMid: '#0e2260',
  shareTop: '#1a2f78',
  shareMid: '#0a1546',
  shareBottom: '#050b26',
  earthRim: '#9cc0ff',
  earthRimEdge: '#6fa2ff',
  mapLand: '#1d3a86',
  mapStroke: '#7fa6ff',
  mapDot: '#d6dcf2',
  mapDotLive: '#f2c46d',
  // La vague : pays en contact, contact fait, à venir (mêmes teintes que le globe)
  waveLive: '#ffe3a0',
  waveDone: '#c08a3a',
  waveNext: '#3566c8',
  white: '#ffffff',
  whiteSoft: 'rgba(255,255,255,0.4)',
  transparent: 'transparent',
} as const;

/** Dégradés (du haut vers le bas). */
export const gradients = {
  sky: [colors.backgroundGlow, colors.background, colors.background] as const,
  gold: [colors.goldLight, colors.gold, colors.goldDark] as const,
  button: [colors.goldLight, colors.gold] as const,
  /** Voile sous l'heure et la batterie : le texte qui défile s'efface au lieu de se superposer. */
  statusScrim: [colors.backgroundGlow, 'rgba(18,35,94,0.85)', 'rgba(18,35,94,0)'] as const,
  segmentActive: ['#24397f', '#162a68'] as const,
  meditation: ['#0b1640', '#040820', colors.backgroundDeep] as const,
  share: [colors.shareTop, colors.shareMid, colors.shareBottom] as const,
  anniversary: ['rgba(246,213,142,0.16)', 'rgba(246,213,142,0.05)'] as const,
};

export type ColorName = keyof typeof colors;
