/** Réglages fixes de l'app (pas des préférences de l'utilisateur). */
export const appConfig = {
  /** Adresse de l'app web, donnée dans les partages. */
  webUrl: 'https://dimanche-11h.netlify.app',
  /** Point d'arrivée des statistiques anonymes (le même que l'app web). */
  statsUrl: 'https://dimanche-11h.netlify.app/api/stat',
  messageUrl: 'https://www.rael.org',

  /**
   * Contact planétaire mensuel : masqué tant qu'il n'est pas validé.
   * Le code reste en place : passer à true pour le réactiver.
   */
  planetaryEnabled: false,
  /** Lien du direct du contact planétaire. Vide = pas de direct. */
  planetaryLiveUrl: '',

  /** true = bouton de méditation visible à tout moment (pour tester). */
  meditationTestMode: false,
} as const;
