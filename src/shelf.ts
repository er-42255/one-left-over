import { readFileSync } from 'node:fs';
import { key } from './genrank.ts';
import type { Box, Game, Loose, Week } from './types.ts';
export const boxes: Box[] = JSON.parse(readFileSync(new URL('../data/boxes.json', import.meta.url), 'utf8'));

/** 답에 나온 이름을 상자에 맞춘다. 이름이 꼭 맞는 것만 잇고, 나머지는 '상자를 못 본 게임'으로 남긴다. */
export function join(w: Week): { games: Game[]; loose: Loose[] } {
  const by = new Map(boxes.flatMap((b) => [b.name, ...b.also].map((n) => [key(n), b] as const)));
  const games = new Map<string, Game>(), loose = new Map<string, Loose>();
  for (const q of w.questions) for (const p of q.picks) {
    const names = [p.name, ...[...p.name.matchAll(/[(\[](.*?)[)\]]/g)].map((m) => m[1])], b = names.map((n) => by.get(key(n))).find(Boolean);
    if (!b) { const l = loose.get(p.slug) ?? { slug: p.slug, name: p.name, n: 0 }; l.n += p.n; loose.set(p.slug, l); continue; }
    const g = games.get(b.id) ?? { ...b, n: 0, from: [], said: [] }; games.set(b.id, g);
    g.n += p.n; g.said.push(...p.said);
    const had = g.from.find((f) => f.q === q.slug); if (had) had.n = Math.min(q.answers, had.n + p.n); else g.from.push({ q: q.slug, slug: p.slug, n: p.n, line: p.line, by: p.by });
  }
  const down = <T extends { n: number; name: string }>(a: T[]) => a.sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, 'ko'));
  return { games: down([...games.values()]), loose: down([...loose.values()]) };
}
