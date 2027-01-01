import { expect, it } from '@jest/globals';

import zoneList from '@/data/waveZones.json';
import { VISIBLE_CITIES } from '@/domain/cities';
import { buildSundayWave, waveSunday } from '@/domain/wave';
import { WaveEngine } from '../WaveEngine';

const NOW = Date.UTC(2027, 0, 1, 12);

function fly(calm: boolean) {
  const engine = new WaveEngine(VISIBLE_CITIES, zoneList, 0);
  const wave = buildSundayWave(VISIBLE_CITIES, waveSunday(VISIBLE_CITIES, NOW));
  engine.setWave(wave);
  engine.setCalm(calm);
  let clock = 0;
  const run = (seconds: number, check?: () => void) => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      engine.advance(NOW, (clock += 1000 / 30), 1 / 30);
      check?.();
    }
  };
  return { engine, wave, run };
}

it('le vaisseau éclaire la vague, reste à l’écran et garde une inclinaison prévue par ship.png', () => {
  const { engine, wave, run } = fly(false);
  engine.replay();
  run(4);
  run(wave.duration - 5, () => {
    const { ship } = engine;
    expect(ship.light).toBeGreaterThan(0.5);
    expect(ship.behind).toBe(false);
    expect(Math.hypot(ship.x, ship.y)).toBeLessThan(1.3);
    expect(ship.pitch).toBeGreaterThanOrEqual(0);
    expect(ship.pitch).toBeLessThanOrEqual(52);
  });
  run(4);
  expect(engine.ship.light).toBeLessThan(0.05);
});

it('hors de la vague, il tourne autour de la Terre et passe derrière, sans lumière', () => {
  const { engine, run } = fly(false);
  const sides = new Set<boolean>();
  run(40, () => {
    sides.add(engine.ship.behind);
    expect(engine.ship.light).toBeLessThan(0.05);
  });
  expect(sides.size).toBe(2);
});

it('animations réduites : il reste immobile devant la Terre', () => {
  const { engine, run } = fly(true);
  run(1);
  const { x, y } = engine.ship;
  run(5);
  expect(engine.ship.behind).toBe(false);
  expect(engine.ship.x).toBeCloseTo(x);
  expect(engine.ship.y).toBeCloseTo(y);
});
