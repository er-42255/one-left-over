/** 시험용 흉내 답. 글은 시험하려고 지었다. 배포 자료로 쓰지 않는다. */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { QUESTIONS } from '../src/genrank.ts';
const POOL: [string, string][] = [['스팟 잇', '2~8명'], ['할리갈리', '2~6명'], ['스플렌더', '2~4인'], ['다빈치 코드', '2-4명'], ['루미큐브', '2~4명'], ['우봉고', '2~4명'], ['블로커스', '2~4명'], ['딕싯', '3~6명'], ['카르카손', '2~5명'], ['치킨차차', '2~4명'], ['러브레터', '2~6명'], ['젠가', '1명 이상'], ['징고', '2~6명'], ['달무티', '4~8명'], ['텔레스트레이션', '4~8명'], ['꼬치의 달인', '2~4명']];
export const raw = (slug: string, week = '2026-12-20') => {
  const at = QUESTIONS.indexOf(slug);
  const responses = Array.from({ length: 9 }, (_, k) => { const mine = POOL.filter((_, j) => (k * 5 + j * 7 + at) % 17 < 12 - j * 0.6);
    return { model_id: `m${k % 3}`, status: k === 8 ? 'failed' : 'ok', response_text: mine.map(([n, p], j) => `${j + 1}. **${n}**\n   - 시험용 설명, ${k % 2 ? p : '온 가족이 하기 좋습니다'}.`).join('\n'), entities: mine.map(([n]) => ({ id: n, slug: `x-${n}`, name: n })) }; });
  return { question: { slug, text: `시험 질문 ${at + 1}: 보드게임 추천해줘` }, week_start: week, models: [0, 1, 2].map((i) => ({ model_id: `m${i}`, name: `시험 모델 ${i + 1}` })), responses };
};
export async function server(codes: number[] = [], body: object = {}) {
  const log: { url: URL; auth?: string }[] = [];
  const s = createServer((q, r) => { const url = new URL(q.url!, 'http://x'); log.push({ url, auth: q.headers.authorization }); const c = codes.shift() ?? 200; r.writeHead(c, { 'content-type': 'application/json', 'retry-after': '1' }); r.end(JSON.stringify(c === 200 ? { results: url.searchParams.get('slugs')!.split(',').map((x) => raw(x)), missing: [] } : body)); });
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok));
  return { log, base: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, [Symbol.asyncDispose]: async () => { s.closeAllConnections(); await new Promise((ok) => s.close(ok)); } };
}
