import { describe, expect, it } from '@jest/globals';
import en from '../locales/en.json';
import es from '../locales/es.json';
import fr from '../locales/fr.json';
import ja from '../locales/ja.json';
import ko from '../locales/ko.json';

type Tree = { [k: string]: string | Tree };
const flatten = (o: Tree, prefix = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flatten(v, key) };
  }, {});
const vars = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

const reference = flatten(fr);

describe.each([
  ['en', en],
  ['es', es],
  ['ja', ja],
  ['ko', ko],
])('langue %s', (_, locale) => {
  const flat = flatten(locale as Tree);
  it('a exactement les mêmes clés que le français', () => {
    expect(Object.keys(flat).sort()).toEqual(Object.keys(reference).sort());
  });
  it('utilise les mêmes variables que le français', () => {
    for (const [key, value] of Object.entries(reference)) expect([key, vars(flat[key] ?? '')]).toEqual([key, vars(value)]);
  });
});

describe('règle du projet', () => {
  it("n'affiche jamais UTC ni fuseau horaire", () => {
    for (const locale of [fr, en, es, ja, ko])
      for (const value of Object.values(flatten(locale as Tree)))
        expect(value).not.toMatch(/UTC|GMT|fuseau|time ?zone|zona horaria|タイムゾーン|시간대/i);
  });
});
