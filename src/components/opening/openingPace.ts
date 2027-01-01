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
  /** Attente devant l'écran noir du système avant la vidéo, en secondes. */
  waited?: number;
}

/** Au-delà, l'attente avant la vidéo est jugée longue : le tracé est accéléré pour la rattraper. */
const LONG_WAIT = 1.5;

/**
 * Vitesse de lecture qui cale la vidéo sur l'ouverture de l'app :
 * normale si l'app est prête à temps, ralentie si elle tarde, accélérée pour finir une fois le retard pris.
 */
export function openingRate({ position, elapsed, ready, waited = 0 }: OpeningProgress): number {
  const late = waited > LONG_WAIT || elapsed - position > 0.4;
  if (ready) return late ? CATCH_UP : 1;
  return position < EASE_FROM ? 1 : SLOWEST;
}

interface StartupTiming {
  startTime?: number | null;
  initializeRuntimeStart?: number | null;
}

/** Temps passé, en secondes, entre le démarrage de l'app et maintenant (0 si le moteur ne le dit pas). */
export function secondsSinceLaunch(): number {
  const timing = (globalThis.performance as unknown as { rnStartupTiming?: StartupTiming } | undefined)?.rnStartupTiming;
  const start = timing?.startTime || timing?.initializeRuntimeStart;
  if (!start) return 0;
  const seconds = (performance.now() - start) / 1000;
  // iOS peut préparer l'app bien avant qu'on la touche : une durée énorme ne veut rien dire.
  return seconds > 0 && seconds < 20 ? seconds : 0;
}
