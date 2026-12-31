import assert from 'node:assert/strict';
import test from 'node:test';
import { evening, fit, heads, josa, tables, total, verdict, type Play } from '../browser/seat.ts';
import { boxes } from '../src/shelf.ts';
const G: Play[] = boxes.map((b, i) => ({ ...b, n: 99 - i })), g = (id: string) => G.find((x) => x.id === id)!, five = [14, 14, 14, 10, 7];
test('다섯이면 다빈치 코드는 한 명이 남고 할리갈리는 다 앉는다', () => { assert.deepEqual(fit(g('davinci-code'), five), { ok: false, why: 'over', left: 1 }); assert.equal(verdict(g('davinci-code'), five), '한 명이 남는다'); assert.equal(fit(g('halli-galli'), five).ok, true); });
test('막내 나이가 모자라면 앉지 못한다', () => assert.equal(verdict(g('dixit'), five), '만 8세부터'));
test('저녁 차례: 모든 식구 구성과 시간에서 규칙을 지킨다', () => {
  for (let n = 2; n <= 10; n++) for (const kid of [4, 7, 9, 14]) for (const t of [30, 60, 120]) { const a = [...Array(n - 1).fill(14), kid], p = evening(G, a, t); assert.ok(p.length <= 3 && total(p) <= t && p.every((x) => fit(x, a).ok) && new Set(p.map((x) => x.id)).size === p.length); }
});
test('해 본 게임은 밀리고 집에 없는 게임은 빠진다', () => { const p = evening(G, five, 60); assert.ok(!evening(G, five, 60, [], [p[0].id]).some((x) => x.id === p[0].id)); assert.notDeepEqual(evening(G, five, 60, p.map((x) => x.id)), p); });
test('상을 나누면 아무도 빠지지 않고 어린 쪽에도 어른이 앉는다', () => { for (let n = 4; n <= 10; n++) for (let k = 0; k < n; k++) { const a = Array.from({ length: n }, (_, i) => (i < k ? 5 + i % 6 : 14)), t = tables(a, 'two'); assert.deepEqual(t.flatMap((x) => x.seats).sort((x, y) => x - y), a.map((_, i) => i)); assert.ok(Math.abs(t[0].seats.length - t[1].seats.length) <= 1); assert.ok(t[0].seats.some((i) => a[i] === 14)); } });
test('막내가 어른과 한편이면 자리가 하나 준다', () => { const [t] = tables(five, 'pair'); assert.deepEqual(t, { seats: [0, 1, 2, 3], with: [0, 4] }); assert.equal(fit(g('davinci-code'), t.seats.map((i) => five[i])).ok, true); assert.equal(tables([14, 14, 14], 'pair')[0].with, undefined); });
test('조사와 수', () => { assert.equal(josa('딕싯', '은', '는'), '딕싯은'); assert.equal(josa('로보77', '은', '는'), '로보77은'); assert.equal(josa('도블', '은', '는'), '도블은'); assert.equal(josa('할리갈리', '은', '는'), '할리갈리는'); assert.equal(heads(4), '네 명'); });
