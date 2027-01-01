import { expect, it } from '@jest/globals';

import { OPENING_SECONDS, openingRate } from '../openingPace';

/** Déroule la vidéo et rend le temps réel écoulé à sa dernière image. */
function play(readyAt: number, waited = 0) {
  let position = 0;
  let elapsed = 0;
  while (position < OPENING_SECONDS) {
    position += openingRate({ position, elapsed, ready: elapsed >= readyAt, waited }) * 0.1;
    elapsed += 0.1;
  }
  return elapsed;
}

it('app prête tout de suite : vidéo à vitesse normale, sans à-coup', () => {
  expect(play(0)).toBeCloseTo(OPENING_SECONDS, 0);
});

it('app lente : la vidéo ralentit au lieu de finir trop tôt', () => {
  expect(play(20)).toBeGreaterThan(OPENING_SECONDS * 1.7);
});

it('app prête en retard : la vidéo accélère pour ne pas faire attendre', () => {
  const readyAt = 3;
  const rest = play(readyAt) - readyAt;
  expect(rest).toBeLessThan(0.8);
});

it('long écran noir avant la vidéo : le tracé est accéléré', () => {
  expect(play(0, 3)).toBeLessThan(1.9);
});
