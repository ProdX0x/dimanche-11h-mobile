/** À partir de cette largeur ET hauteur, l'écran est celui d'une tablette ou d'un ordinateur (seuil d'Android). */
export const LARGE_SCREEN = 600;
/** À partir de cette largeur, les listes passent sur deux colonnes. */
const TWO_COLUMNS = 900;
const MAX_SCALE = 1.35;

export interface ScreenSize {
  /** Tablette ou fenêtre d'ordinateur. */
  large: boolean;
  /** Agrandissement des textes et des emblèmes : 1 sur téléphone, jusqu'à 1,35 sur les plus grands écrans. */
  scale: number;
  columns: 1 | 2;
}

/** Taille de l'affichage selon la fenêtre (elle change quand on tourne la tablette ou redimensionne la fenêtre). */
export function screenSize(width: number, height: number): ScreenSize {
  if (Math.min(width, height) < LARGE_SCREEN) return { large: false, scale: 1, columns: 1 };
  // En paysage, c'est la hauteur qui manque : on agrandit moins, pour que l'accueil tienne en entier.
  const ratio = Math.min(width / 700, height / 820);
  // Par pas de 0,05 : redimensionner une fenêtre ne recalcule pas tous les textes à chaque point.
  const scale = Math.round(Math.min(MAX_SCALE, Math.max(1, ratio)) * 20) / 20;
  return { large: true, scale, columns: width >= TWO_COLUMNS ? 2 : 1 };
}
