import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as path } from 'node:path';
import test, { after } from 'node:test';
import { build } from '../src/build.ts';
import { digest, people, pull, QUESTIONS, Stopped } from '../src/genrank.ts';
import { wrong } from '../src/pages.ts';
import { boxes } from '../src/shelf.ts';
import { raw, server } from './fake.ts';
const wait = async () => {}, dir = mkdtempSync(path(tmpdir(), 'bang-')); after(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(`${dir}/w`); writeFileSync(`${dir}/w/2026-12-20.json`, JSON.stringify({ week: '2026-12-20', questions: QUESTIONS.map((q) => digest(raw(q))) }));
const made = await build({ weeks: `${dir}/w`, out: `${dir}/o`, url: 'https://example.org/x', images: false }), none = await build({ weeks: `${dir}/none`, out: `${dir}/e`, url: 'https://example.org', images: false });

test('질문 여덟 개를 한 번에 묻고 키는 머리글에만 싣는다', async () => { await using s = await server(); const w = await pull('k1', { base: s.base, wait }); assert.equal(s.log.length, 1); assert.equal(s.log[0].auth, 'Bearer k1'); assert.equal(s.log[0].url.searchParams.get('language'), 'ko'); assert.equal(w!.questions.length, 8); assert.ok(!JSON.stringify(w).includes('k1')); });
test('429와 503은 쉬었다 다시, 401과 한도 소진은 바로 멈춘다', async () => {
  { await using s = await server([429, 503]); await pull('k', { base: s.base, wait }); assert.equal(s.log.length, 3); }
  { await using s = await server([401]); await assert.rejects(pull('k', { base: s.base, wait }), Stopped); assert.equal(s.log.length, 1); }
  { await using s = await server([429, 429], { code: 'QUOTA_EXCEEDED' }); await assert.rejects(pull('k', { base: s.base, wait }), /QUOTA/); assert.equal(s.log.length, 1); }
});
test('인원은 그 게임 이야기 안에서만 읽는다', () => {
  assert.deepEqual(people('1. **딕싯** (3~6인)\n2. 젠가', '딕싯', ['젠가']), { min: 3, max: 6 }); assert.equal(people('1. 딕싯\n2. 젠가: 2~4명', '딕싯', ['젠가']), null);
  assert.deepEqual(people('### 스플렌더\n- 인원: 2인~4인\n', '스플렌더', []), { min: 2, max: 4 }); assert.equal(people('딕싯과 젠가는 2~4명', '딕싯', ['젠가']), null); assert.equal(people('할리갈리: 7~10세, 15~20분', '할리갈리', []), null);
});
test('다음 줄 게임과 이름이 긴 형제의 인원은 가져오지 않는다', () => {
  assert.equal(people('루핑 루이: 난이도는 쉬움이고 4세 이상에게 맞아요.\n도블: 5세 이상 권장이고 2~8명이 할 수 있어요.', '루핑루이', ['Dobble']), null);
  assert.equal(people('### 도블 포켓몬\n6세 이상 2 ~ 8명', '도블', ['도블 포켓몬']), null); assert.deepEqual(people('### 도블 포켓몬\n6세 이상 2 ~ 6명\n### 도블\n6세 이상 2 ~ 8명', '도블', ['도블 포켓몬']), { min: 2, max: 8 });
  assert.deepEqual(people('사보타지 카드 보드게임\n\n8세 이상 3 ~ 9명이 즐겨요.', '사보타지', []), { min: 3, max: 9 });
  assert.deepEqual(people('### 사보타지 카드 보드게임\n[사보타지 카드 보드게임](https://a.example/1)\n8세 이상 3 ~ 9명이 즐겨요.', '사보타지', []), { min: 3, max: 9 });
  assert.deepEqual(people('**아줄**: 타일을 모아 벽을 꾸미는 게임\n- 인원: 2~4명', '아줄', []), { min: 2, max: 4 });
});
test('GenRank가 다른 이름으로 묶은 게임도 답에 적힌 이름으로 찾는다', () => {
  const r = raw(QUESTIONS[0]); r.responses = [{ model_id: 'm0', status: 'ok', response_text: '도블 포켓몬: 6세 이상 2~6명이 해요.\n도블: 같은 그림을 찾아요. 2~8명이 할 수 있어요.', entities: [{ id: 'a', slug: 'spot-it', name: 'Spot It' }, { id: 'b', slug: 'p', name: '도블 포켓몬' }] }];
  const [a, b] = digest(r).picks; assert.ok(a.line.startsWith('도블: ')); assert.deepEqual([a.said[0].max, b.said[0].max], [8, 6]);
});
test('상자와 다른 인원을 찾아낸다', () => { const d = made.site.games.find((g) => g.id === 'dixit')!; assert.ok(wrong(d).length); assert.ok(made.pages.find((p) => p.path === 'g/dixit/')!.html.includes('3~6명(')); assert.equal(wrong(made.site.games.find((g) => g.id === 'halli-galli')!).length, 0); });
test('이름이 맞는 상자만 잇는다', () => { assert.ok(made.site.games.some((g) => g.id === 'dobble')); assert.deepEqual(made.site.loose.map((l) => l.name).sort(), ['꼬치의 달인', '젠가']); const k = boxes.flatMap((b) => [b.name, ...b.also]); assert.equal(new Set(boxes.map((b) => b.id)).size, boxes.length); assert.ok(k.length); for (const b of boxes) assert.ok(b.min <= b.max && b.minutes > 0 && b.url.startsWith('https://www.koreaboardgames.com/product/')); });
test('쪽마다 제목, 설명, 그림 주소가 다르고 첫 HTML에 내용이 있다', () => {
  for (const re of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/, /og:image" content="(.*?)"/, /canonical" href="(.*?)"/]) { const v = made.pages.map((p) => re.exec(p.html)![1]); assert.equal(new Set(v).size, v.length, String(re)); }
  const h = made.pages[0].html.replace(/<script.*?<\/script>/gs, ''); for (const s of ['할리갈리', '2~6명', 'GenRank.com', '12월 20일 주', '/c/products-baby-boardgames']) assert.ok(h.includes(s), s); assert.ok(!made.pages.some((p) => /noindex/.test(p.html)));
});
test('안쪽 링크가 모두 열린다', () => { for (const [d, m] of [['o', made], ['e', none]] as const) for (const p of m.pages) for (const [, u] of p.html.matchAll(/(?:href|src)="([^"#?]+)/g)) if (!u.startsWith('http')) { const f = path(dir, d, p.path, u); assert.ok(existsSync(u.endsWith('/') ? path(f, 'index.html') : f), `${p.path} ${u}`); } });
test('답이 없으면 없다고 적고 상자만으로 고른다', () => { assert.ok(none.pages[0].html.includes('아직 못 받았다')); assert.ok(!none.pages[0].html.includes('AI가 권한 게임 가운데')); });
test('올릴 파일에 키가 없다', () => { for (const f of readdirSync(`${dir}/o`, { recursive: true, encoding: 'utf8' })) if (/\.(html|js|xml|txt|css)$/.test(f)) assert.doesNotMatch(readFileSync(path(dir, 'o', f), 'utf8'), /Bearer|GENRANK_API_KEY/); });
