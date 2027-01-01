import { describe, expect, it } from '@jest/globals';

import { screenSize } from '../screenSize';

describe('taille de l’affichage', () => {
  it('ne change rien sur téléphone, même tourné', () => {
    for (const [w, h] of [
      [320, 568],
      [393, 852],
      [440, 956],
      [852, 393],
    ] as const) {
      expect(screenSize(w, h)).toEqual({ large: false, scale: 1, columns: 1 });
    }
  });

  it('agrandit sur tablette, sans dépasser le maximum', () => {
    expect(screenSize(744, 1133)).toEqual({ large: true, scale: 1.05, columns: 1 }); // iPad mini
    expect(screenSize(834, 1210)).toEqual({ large: true, scale: 1.2, columns: 1 }); // iPad 11 pouces
    expect(screenSize(1032, 1376)).toEqual({ large: true, scale: 1.35, columns: 2 }); // iPad 13 pouces
    expect(screenSize(2000, 2000).scale).toBe(1.35);
  });

  it('agrandit moins en paysage, où la hauteur manque', () => {
    expect(screenSize(1210, 834)).toEqual({ large: true, scale: 1, columns: 2 });
    expect(screenSize(1376, 1032)).toEqual({ large: true, scale: 1.25, columns: 2 });
  });
});
