/**
 * Horloge de l'app. En temps normal, c'est l'heure du téléphone.
 * EXPO_PUBLIC_DEMO_NOW (instant en millisecondes, fixé à la compilation) ne sert qu'aux captures
 * de la fiche App Store : l'app démarre à cet instant puis avance normalement. Jamais défini
 * pour les versions publiées.
 */
const demo = Number(process.env.EXPO_PUBLIC_DEMO_NOW ?? '');
const offset = Number.isFinite(demo) && demo > 0 ? demo - Date.now() : 0;

/** Vrai seulement dans la version de capture (instant fixé à la compilation). */
export const isDemoClock = offset !== 0;

export function appNow(): number {
  return Date.now() + offset;
}
