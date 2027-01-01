import { expect, it } from '@jest/globals';

import zoneList from '@/data/waveZones.json';
import { VISIBLE_CITIES } from '@/domain/cities';
import { buildSundayWave, waveSunday } from '@/domain/wave';
import { WaveEngine } from '../WaveEngine';

const NOW = Date.UTC(2027, 0, 1, 12);

it('toucher la carte en pause allume toujours les villes nommées', () => {
  const wave = buildSundayWave(VISIBLE_CITIES, waveSunday(VISIBLE_CITIES, NOW));
  for (const lon of [-150, -75, 0, 10, 77, 139]) {
    const engine = new WaveEngine(VISIBLE_CITIES, zoneList, 0);
    let index = -1;
    engine.subscribe((s) => (index = s.index));
    engine.setWave(wave);
    engine.scrub(lon);
    engine.endScrub();
    for (let i = 0; i < 40; i++) engine.advance(NOW, i * 50, 0.05);
    const named = wave.contacts[index]!.cities.map((c) => VISIBLE_CITIES.findIndex((v) => v.id === c.id));
    expect(Math.min(...named.map((i) => engine.cities[i]!))).toBeGreaterThan(0.9);
  }
});
