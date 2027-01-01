/** Durée de la vidéo d'ouverture à vitesse normale (déjà accélérée à la fabrication : 10,4 s → 2,6 s). */
export const OPENING_SECONDS = 2.6;

/** Passé ce point, le tracé ralentit tant que l'app n'est pas prête, pour ne pas finir trop tôt. */
const EASE_FROM = OPENING_SECONDS * 0.45;
const SLOWEST = 0.4;
const CATCH_UP = 1.6;

export interface OpeningProgress {
  /** Position dans la vidéo, en secondes. */
  position: number;
  /** Temps réel écoulé depuis le départ de la vidéo, en secondes. */
  elapsed: number;
  /** L'app est prête à être montrée. */
  ready: boolean;
}

/**
 * Vitesse de lecture qui cale la vidéo sur l'ouverture de l'app :
 * normale si l'app est prête à temps, ralentie si elle tarde, accélérée pour finir une fois le retard pris.
 */
export function openingRate({ position, elapsed, ready }: OpeningProgress): number {
  const late = elapsed - position > 0.4;
  if (ready) return late ? CATCH_UP : 1;
  return position < EASE_FROM ? 1 : SLOWEST;
}
