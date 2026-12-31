import { boxes } from './shelf.ts';
import type { Pick, Question, Said, Week } from './types.ts';

export const API = 'https://www.genrank.com/api/v2';
export const SITE = 'https://www.genrank.com/ko-kr';
export const CATEGORY = 'products-baby-boardgames';
export const QUESTIONS = ['board-games-families-kids-ko', 'baby-boardgames-best-general', 'baby-boardgames-best-toddler-boardgames', 'baby-boardgames-best-toddler-boardgames-2', 'baby-boardgames-transactional-toddler-boardgames', 'baby-boardgames-best-memory-games', 'baby-boardgames-best-educational-games', 'board-games-offer-value-price-ko'];

type Raw = {
  question: { slug: string; text: string }; week_start: string | null;
  models: { model_id: string; name: string }[];
  responses: { model_id: string; status: string; week_start?: string; response_text: string | null; entities: { id: string; slug: string; name: string }[] }[];
};
export class Stopped extends Error {}

export async function ask(key: string, { base = API, wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), tries = 4 } = {}): Promise<Raw[]> {
  const url = `${base}/questions/results?${new URLSearchParams({ slugs: QUESTIONS.join(','), language: 'ko' })}`;
  let last = '연결 실패';
  for (let i = 1; i <= tries; i++) {
    let res: Response;
    try { res = await fetch(url, { headers: { Authorization: `Bearer ${key}`, 'User-Agent': 'one-left-over/1.0' }, signal: AbortSignal.timeout(30_000) }); }
    catch { await wait(3000 * i); continue; }
    if (res.ok) return ((await res.json()) as { results: Raw[] }).results;
    const code = ((await res.json().catch(() => ({}))) as { code?: string }).code ?? '';
    last = `${res.status} ${code}`.trim();
    if (code === 'QUOTA_EXCEEDED' || ![429, 500, 502, 503, 504].includes(res.status)) break;
    await wait(Math.min(90, Number(res.headers.get('retry-after')) || 8 * i) * 1000);
  }
  throw new Stopped(`GenRank 답을 받지 못했다: ${last}`);
}

export const key = (s: string) => s.replace(/[(\[].*?[)\]]/g, '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const PEOPLE = /(\d{1,2})\s*(?:인|명)?\s*[~∼〜\-–]\s*(\d{1,2})\s*(?:인|명)/;
const clean = (l: string) => l.replace(/\[(.*?)\]\(.*?\)/g, '$1').replace(/[*_#`>|]+/g, ' ').replace(/^\s*(?:[-•·]|\d+[.)])\s*/, '').replace(/\s+/g, ' ').trim();

/** 이 줄이 바로 그 게임 이야기인지. '도블'을 찾을 때 '도블 포켓몬' 줄은 남의 줄이다. */
function about(line: string, me: string, others: string[]): boolean {
  let k = key(line); for (const o of others) if (o !== me && o.includes(me)) k = k.replaceAll(o, ' ');
  return k.includes(me);
}
const LABEL = /^(?!.{0,12}(?:인원|플레이|연령|나이|시간|난이도|특징|추천|가격|장점))[^:：]{1,24}[:：]/;
/** 게임 이름이 나온 줄부터 다른 게임이 나오기 전까지에서 인원을 찾는다. 석 줄 넘게는 보지 않는다. */
export function people(text: string, name: string, others: string[]): { min: number; max: number } | null {
  const lines = text.split('\n'), me = key(name), all = others.map(key).filter((o) => o && o !== me), rest = all.filter((o) => !me.includes(o));
  const at = lines.findIndex((l) => about(l, me, all)); if (at < 0) return null;
  const told = /[:：].{6,}/.test(clean(lines[at]).slice(name.length));   // '이름: 설명'이면 거기서 끝난 이야기다. 뒤에서는 '인원'이라고 적은 줄만 본다
  for (let i = at; i <= Math.min(lines.length - 1, at + 3); i++) {
    if (rest.some((o) => key(lines[i]).includes(o)) || (i > at && LABEL.test(clean(lines[i])))) return null;
    if (i > at && told && !/인원|플레이어/.test(lines[i])) continue;
    const m = PEOPLE.exec(lines[i]); if (m && +m[1] <= +m[2] && +m[2] <= 20) return { min: +m[1], max: +m[2] };
  }
  return null;
}

/** 한 게임의 다른 이름들. 답은 '도블'이라 쓰고 GenRank는 'Spot It'으로 묶기도 한다. */
const alias = (n: string) => { const k = key(n), b = boxes.find((x) => [x.name, ...x.also].some((a) => key(a) === k)); return b ? [...new Set([n, b.name, ...b.also])] : [n]; };
export function digest(r: Raw): Question {
  const who = new Map(r.models.map((m) => [m.model_id, m.name])), ok = r.responses.filter((a) => a.status !== 'failed'), picks = new Map<string, Pick>();
  for (const a of ok) {
    const names = a.entities.map((e) => e.name), text = a.response_text ?? '', by = who.get(a.model_id) ?? '';
    for (const e of new Map(a.entities.map((x) => [x.id, x])).values()) {
      const p = picks.get(e.id) ?? { slug: e.slug, name: e.name, n: 0, line: '', by: '', said: [] as Said[] }; picks.set(e.id, p); p.n++;
      const mine = alias(e.name), rest = [...names, ...boxes.map((b) => b.name)].filter((n) => !mine.some((m) => key(m) === key(n))); let s: ReturnType<typeof people> = null; for (const m of mine) if ((s = people(text, m, rest))) break;
      if (s) p.said.push({ ...s, by });
      if (!p.line) { const l = text.split('\n').map(clean).find((x) => mine.some((m) => about(x, key(m), rest.map(key)) && x.length > m.length + 6)); if (l) { p.line = l.length > 90 ? l.slice(0, 89) + '…' : l; p.by = by; } }
    }
  }
  return { slug: r.question.slug, text: r.question.text, answers: ok.length, picks: [...picks.values()].sort((a, b) => b.n - a.n) };
}

export async function pull(apiKey: string, opt: Parameters<typeof ask>[1] = {}): Promise<Week | null> {
  const raw = (await ask(apiKey, opt)).filter((r) => r.week_start && r.responses.some((a) => a.status !== 'failed'));
  if (!raw.length) return null;
  const week = raw.map((r) => r.week_start!).sort().at(-1)!;
  return { week, questions: raw.filter((r) => r.week_start === week).map(digest) };   // 다른 주의 답은 섞지 않는다
}
