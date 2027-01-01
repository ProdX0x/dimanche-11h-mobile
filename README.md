# Love Contact — app mobile

Nom sur les stores : « Love Contact · Dimanche 11h ».

App iOS et Android du contact télépathique du dimanche : l'heure locale quand il est dimanche 11h au Japon, la vague du dimanche 11h autour de la Terre, les rappels et la méditation guidée.

Réécriture en **React Native + Expo** de l'app web [dimanche-11h.netlify.app](https://dimanche-11h.netlify.app) (version de référence v1.5.1).

## Technique

- Expo SDK 58, React Native 0.88, React 19, TypeScript strict
- Navigation : Expo Router (`src/app/`, un fichier = un écran)
- Textes : i18next, **un fichier JSON par langue** dans `src/i18n/locales/` (fr, en, es, ja, ko). Le français fait référence : un test vérifie que les 4 autres langues ont les mêmes clés et les mêmes variables.
- Thème : **bibliothèque unique** dans `src/theme/` (couleurs, dégradés, espacements, rayons des cartes, typographie, halos). Une règle de lint interdit tout code couleur en dehors de ce dossier.
- Composants communs : `src/components/ui/` (Card, Button, Chip, GoldText, GoldSwitch, OptionPicker, Screen, StarrySky…)
- Notifications : locales et natives (`expo-notifications`), programmées sur le téléphone pour les 6 prochaines semaines. Aucun serveur.
- Statistiques : anonymes, envoyées au même compteur que l'app web (aucun identifiant).

## Règles du projet

- Jamais d'UTC ni de fuseau horaire visible : seulement l'heure locale de chaque pays, avec le Japon comme référence commune. Les fuseaux ne servent qu'en interne (`src/domain/time.ts`). Un test le vérifie dans les 5 langues.
- Contact planétaire mensuel masqué (`appConfig.planetaryEnabled = false`), code conservé.
- Pays sans membre : villes invisibles sur la carte et dans les listes, mais présentes dans la recherche et « Ma ville ».

## Arborescence

```
src/
  app/            écrans (Expo Router) : (tabs)/index, live, my-contact, world, settings ; meditation ; share
  components/     composants métier (carte du monde, ligne de vague, image à partager…)
    ui/           composants de base, tous construits sur le thème
  config/         réglages fixes (adresses, fonctions masquées)
  data/           villes, pays (5 langues), contour de la carte
  domain/         logique pure et testée : heures, villes, vagues, rappels
  hooks/          useNow, useHome, useCityOptions…
  i18n/           i18next + locales/*.json
  services/       notifications, statistiques
  state/          réglages de l'utilisateur (gardés sur le téléphone)
  theme/          couleurs, espacements, typographie, effets
scripts/import-from-web.mjs   régénère data/ et locales/ depuis l'app web
```

## Commandes

```bash
npm install
npm start            # serveur de développement (Expo Go)
npm run typecheck    # TypeScript
npm run lint         # ESLint + Prettier
npm test             # tests (heures, rappels, traductions)
```

## Fabrication et publication

- `eas.json` : profils `preview` (installation directe) et `production` (stores).
- `.eas/workflows/testflight.yml` : fabrique l'app iOS dans le cloud et l'envoie sur TestFlight.
- `.eas/workflows/android.yml` : fabrique l'app Android.
- Identifiant de l'app : `com.prodx0x.lovecontact` (iOS et Android).

## Ouverture animée

`src/components/opening/` : le symbole se dessine en or (`expo-video`) pendant que l'app se charge ; l'app n'est construite qu'une fois le symbole entier, pour ne pas faire saccader le tracé. L'écran système (splash) est noir et vide, pour que le raccord soit invisible. `openingPace.ts` cale la vitesse sur le chargement : normale, ralentie si l'app tarde, accélérée pour finir. Si la vidéo ne démarre pas, l'app s'ouvre sans elle. Toucher l'écran passe l'ouverture.

Changer la vidéo : `scripts/prepare-opening-video.sh original.mov` (recadrage, accélération, compression), puis adapter `OPENING_SECONDS` si la durée change.

## La vague (globe)

`src/components/wave/` : `WaveEngine` (temps, caméra, lumières), `EarthRenderer` + `shaders` (OpenGL, expo-gl), `WaveHero` (premier écran). Tout part de `VISIBLE_CITIES` : ajouter ou retirer une ville dans `cities.json` change le point, les ondes et les listes.
`assets/wave/zones.png` donne pour chaque pixel de la Terre un numéro de `src/data/waveZones.json` (source : timezone-boundary-builder 2025b, © contributeurs d'OpenStreetMap, ODbL) ; `surface.jpg` : lumières NASA et relief. Sans OpenGL, l'écran revient à la carte simple.
