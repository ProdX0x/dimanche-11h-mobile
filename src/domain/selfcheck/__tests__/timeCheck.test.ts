import { describe, expect, it } from '@jest/globals';

import expected from '../expected.json';
import { computeFingerprints, runTimeCheck } from '../timeCheck';

// Outils de Node, seulement pour régénérer la référence (les types Node ne sont pas chargés dans l'app).
declare const require: (module: string) => { writeFileSync: (path: string, data: string) => void };
declare const process: { env: Record<string, string | undefined> };
declare const __dirname: string;

describe('contrôle des heures sur l’appareil', () => {
  it('les empreintes de référence correspondent au calcul vérifié sur ordinateur', () => {
    const actual = computeFingerprints();
    // GEN_TIMECHECK=1 npx jest timeCheck : régénère la référence (après un changement voulu des villes ou du calcul).
    if (process.env.GEN_TIMECHECK) require('fs').writeFileSync(`${__dirname}/../expected.json`, `${JSON.stringify(actual, null, 1)}\n`);
    else expect(actual).toEqual(expected);
  });

  it('ne signale aucun écart quand tout est juste', () => {
    expect(runTimeCheck(expected as Record<string, string>).mismatches).toEqual([]);
  });

  it('signale la ville dont une heure serait fausse', () => {
    const wrong = { ...(expected as Record<string, string>), paris: '00000000' };
    expect(runTimeCheck(wrong).mismatches).toEqual(['paris']);
  });
});
