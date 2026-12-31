import { fit, heads, josa, range, type Play } from '../browser/seat.ts';
import { CATEGORY, SITE } from './genrank.ts';
import type { Game, Loose, Question, Week } from './types.ts';

export const NAME = '한 명이 남는다';
export const SHORT: Record<string, string> = { 'board-games-families-kids-ko': '아이 있는 집', 'baby-boardgames-best-general': '많이 찾는 게임', 'baby-boardgames-best-toddler-boardgames': '유아 첫 게임', 'baby-boardgames-best-toddler-boardgames-2': '유아 게임 더', 'baby-boardgames-transactional-toddler-boardgames': '유아 게임 살 때', 'baby-boardgames-best-memory-games': '기억력 게임', 'baby-boardgames-best-educational-games': '배우는 게임', 'board-games-offer-value-price-ko': '값싼 게임' };
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const q = (s: string) => `${SITE}/q/${s}`, e = (s: string) => `${SITE}/e/${encodeURIComponent(s)}`;
const day = (w: string) => `${+w.slice(5, 7)}월 ${+w.slice(8)}일 주`;
export type Site = { url: string; week: Week | null; games: Game[]; loose: Loose[] };
export type Page = { path: string; title: string; desc: string; og: [string, string, number]; html: string };
const play = ({ id, name, min, max, age, minutes, n }: Game): Play => ({ id, name, min, max, age, minutes, n });
export const family = (n: number) => (n === 5 ? [14, 14, 14, 10, 7] : n < 3 ? [14, 7] : [...Array<number>(n - (n > 5 ? 3 : 2)).fill(14), ...(n > 5 ? [12, 10, 7] : [10, 7])]);

function shell(s: Site, p: Omit<Page, 'html'> & { body: string; data?: unknown; n?: number }): Page {
  const up = '../'.repeat(p.path.split('/').length - 1), img = `${s.url}og/${p.path.replaceAll('/', '-') || 'home-'}.png`.replace('-.png', '.png');
  const nav = [2, 3, 4, 5, 6, 7, 8].map((n) => `<a href="${up}p/${n}/"${p.path === `p/${n}/` ? ' aria-current="page"' : ''}>${n}명</a>`).join('');
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.title)}</title><meta name="description" content="${esc(p.desc)}"><link rel="canonical" href="${s.url}${p.path}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${s.url}${p.path}"><meta property="og:image" content="${img}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#F4BE2E"><link rel="icon" type="image/svg+xml" href="${up}icon.svg"><link rel="preload" as="font" type="font/woff2" href="${up}dohyeon.woff2" crossorigin><link rel="stylesheet" href="${up}bang.css"></head><body${p.n ? ` data-n="${p.n}"` : ''}><header><a class="name" href="${up || './'}">${NAME}</a><nav aria-label="사람 수로 찾기">${nav}</nav></header>${p.body}<footer>${s.week ? `<p><b>출처: <a href="${SITE}">GenRank.com</a></b> ${day(s.week.week)} 측정, <a href="${SITE}/c/${CATEGORY}">보드게임 분야</a></p>` : `<p><b>출처: <a href="${SITE}">GenRank.com</a></b></p>`}<p>인원, 나이, 시간은 <a href="https://www.koreaboardgames.com">코리아보드게임즈</a> 상품 쪽에 적힌 값이다. 같은 이름이라도 판이 다르면 인원이 다를 수 있으니 상자 옆면을 한 번 더 본다.</p></footer>${p.data ? `<script type="application/json" id="d">${JSON.stringify(p.data).replaceAll('<', '\\u003c')}</script><script type="module" src="${up}main.js"></script>` : ''}</body></html>`;
  return { ...p, html };
}
const rows = (gs: Game[], up: string, ages: number[]) => `<ol id="games">${gs.map((g) => { const f = fit(play(g), ages); return `<li data-id="${g.id}"${f.ok ? '' : ' class="no"'}><button type="button" data-on="${g.id}">${esc(g.name)}</button><span class="dots" aria-hidden="true"></span><span class="v">${f.ok ? '다 앉는다' : ''}</span><span class="m">${range(g)}${g.age ? `, 만 ${g.age}세부터` : ''}, ${g.minutes}분</span>${g.n ? `<a href="${up}g/${g.id}/">답 ${g.n}개</a>` : `<a href="${g.url}">상자 정보</a>`}</li>`; }).join('')}</ol>`;

function board(s: Site, n: number, home: boolean): string {
  const up = home ? '' : '../../', ages = family(n), top = s.games.slice(0, 10), k = top.filter((g) => fit(play(g), ages).ok).length;
  const h1 = home ? '우리 식구가 <br>다 앉는 보드게임' : `${heads(n)}이 <br>다 앉는 보드게임`;
  const lead = s.week ? 'AI가 권한 게임 가운데 상자에 적힌 인원과 나이가 맞는 것만 상에 올린다.' : '상자에 적힌 인원과 나이로 고른다.';
  return `<main><div class="play"><div class="room"><div id="floor"><div id="tops"></div></div><p id="say" aria-live="polite"></p><div id="modes" role="group" aria-label="앉는 법"></div></div>
<div class="side"><h1>${h1}</h1><p class="lead">${lead}</p><div class="set"><span class="count"><button type="button" id="less" aria-label="한 명 빼기">−</button><output id="n">${n}명</output><button type="button" id="more" aria-label="한 명 더하기">+</button></span><span class="tip">방석을 누르면 나이를 바꾼다</span></div>
<div class="set"><fieldset id="mins"><legend class="vh">놀 시간</legend>${[[30, '30분'], [60, '1시간'], [120, '2시간']].map(([v, t]) => `<label><input type="radio" name="mins" value="${v}"><span>${t}</span></label>`).join('')}</fieldset><label class="at"><input type="time" id="at" value="19:30"><span>시작</span></label></div>
<div id="plan"></div><div id="acts" hidden><button type="button" class="big" id="copy">단톡방에 보낼 글 복사</button><button type="button" class="s" id="played">다 했다</button></div><p id="did" role="status"></p></div></div>
<section class="all"><h2 id="left">${s.week ? `많이 권한 ${top.length}개 가운데 ${heads(n)}에게 맞는 건 ${k ? `${k}개` : '없다'}` : 'AI가 권한 게임은 아직 못 받았다'}</h2>${s.week ? '<p>이름을 누르면 상에 올라간다. 빈 방석은 앉지 못하는 사람이다.</p>' : '<p>이번 주 답을 받지 못해 상자 정보만으로 고른다.</p>'}${rows(s.games, up, ages)}${s.loose.length && home ? `<p class="loose">상자를 확인하지 못해 뺀 이름: ${s.loose.slice(0, 14).map((l) => `<a href="${e(l.slug)}">${esc(l.name)}</a>`).join(', ')}</p>` : ''}</section>${s.week ? asked(s.week.questions, up) : ''}</main>`;
}
const asked = (qs: Question[], up: string) => `<section class="asked"><h2>AI에게 물은 말</h2><ul>${qs.map((x) => `<li><a href="${up}q/${x.slug}/">${SHORT[x.slug] ?? esc(x.text)}</a> <span>${esc(x.text)}</span></li>`).join('')}</ul></section>`;

/** AI 답이 적은 인원과 상자에 적힌 인원 */
export const wrong = (g: Game) => g.said.filter((x) => x.min !== g.min || x.max !== g.max);
function game(s: Site, g: Game): Page {
  const w = wrong(g), text = new Map(s.week!.questions.map((x) => [x.slug, x])), who = [...Map.groupBy(w, (x) => `${x.min}~${x.max}명`)].map(([k, v]) => `${k}(${[...new Set(v.map((x) => x.by))].join(', ')})`);
  const said = !g.said.length ? '권하면서 몇 명이 하는지 적은 답은 찾지 못했다.' : w.length ? `인원을 적은 답 ${g.said.length}개 가운데 ${w.length}개가 상자와 다르게 적었다. ${who.join(', ')}. 다른 판을 보고 적었을 수도 있다.` : `인원을 적은 답 ${g.said.length}개가 모두 상자와 같다.`;
  const body = `<main class="page"><h1>${esc(josa(g.name, '은', '는'))} <br>${g.min === g.max ? heads(g.max) : `${heads(g.max)}까지`}</h1><div class="seats" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < g.max ? '' : 'x'}"></i>`).join('')}</div>
<p class="facts">${range(g)}${g.age ? `, 만 ${g.age}세부터` : ', 나이는 적혀 있지 않다'}, ${g.minutes}분. <a href="${g.url}">상자 정보 보기</a></p><p>${said}</p>
<p>${g.max < 10 ? `<a class="big" href="../../?a=${family(Math.max(2, g.max)).join('.')}">${heads(Math.max(2, g.max))}이 앉은 상 보기</a>` : ''}</p>
<h2>이 게임을 권한 답</h2><ul class="told">${g.from.sort((a, b) => b.n - a.n).map((f) => `<li><a href="${q(f.q)}">${esc(text.get(f.q)!.text)}</a><span>답 ${text.get(f.q)!.answers}개 가운데 <a href="${e(f.slug)}">${f.n}개</a>가 권했다</span>${f.line ? `<q>${esc(f.line)}</q><cite>${esc(f.by)}</cite>` : ''}</li>`).join('')}</ul><p class="loose">GenRank ${day(s.week!.week)} 측정</p></main>`;
  return shell(s, { path: `g/${g.id}/`, title: `${g.name} 몇 명이 하나: ${range(g)} | ${NAME}`, desc: `${josa(g.name, '은', '는')} 상자에 ${range(g)}${g.age ? `, 만 ${g.age}세부터` : ''}, ${g.minutes}분으로 적혀 있다. AI 답 ${g.n}개가 권했다.`, og: [`${josa(g.name, '은', '는')}`, `${heads(g.max)}까지`, g.max], body });
}
function question(s: Site, x: Question): Page {
  const here = s.games.filter((g) => g.from.some((f) => f.q === x.slug)), n = (g: Game) => g.from.find((f) => f.q === x.slug)!.n, five = here.filter((g) => g.max >= 5).length;
  const body = `<main class="page"><h1>${SHORT[x.slug] ?? '물은 말'}, <br>다섯이 앉는 건 ${five ? `${five}개` : '없다'}</h1><p>“<a href="${q(x.slug)}">${esc(x.text)}</a>”에 답 ${x.answers}개가 권한 게임 가운데 상자를 확인한 ${here.length}개다.</p><ol class="rank">${here.sort((a, b) => n(b) - n(a)).map((g) => `<li><a href="../../g/${g.id}/">${esc(g.name)}</a><span class="dots">${Array.from({ length: 8 }, (_, i) => `<i class="${i < g.max ? '' : 'x'}"></i>`).join('')}</span><span>${range(g)}</span><span>답 ${n(g)}개</span></li>`).join('')}</ol><p class="loose">GenRank ${day(s.week!.week)} 측정</p></main>`;
  return shell(s, { path: `q/${x.slug}/`, title: `${SHORT[x.slug] ?? x.text}: 몇 명까지 앉나 | ${NAME}`, desc: `“${x.text}”에 AI가 권한 게임 ${here.length}개의 상자 인원. 다섯 명이 다 앉는 것은 ${five}개.`, og: [SHORT[x.slug] ?? '보드게임', `다섯이 앉는 건 ${five}개`, 5], body });
}
export function pages(s: Site): Page[] {
  const data = (n: number, home: boolean) => { const a = family(n), miss = s.week ? s.games.find((g) => !fit(play(g), a).ok && fit(play(g), a).ok === false && g.max === n - 1) : undefined; return { games: s.games.map(play), ages: a, up: home ? '' : '../../', show: miss?.id ?? null }; };
  const fits = (n: number) => s.games.filter((g) => g.min <= n && g.max >= n);
  const out = [shell(s, { path: '', title: `${NAME}: 우리 식구가 다 앉는 보드게임 고르기`, desc: '식구 수와 나이를 놓으면 AI가 권한 보드게임 가운데 모두 앉을 수 있는 것으로 저녁 차례를 짜 준다.', og: ['우리 식구가', '다 앉는 보드게임', 4], body: board(s, 5, true), data: data(5, true) })];
  for (let n = 2; n <= 8; n++) out.push(shell(s, { path: `p/${n}/`, title: `${n}명이 할 보드게임 | ${NAME}`, desc: `${n}명이 다 앉는 게임 ${fits(n).length}개. ${fits(n).slice(0, 4).map((g) => g.name).join(', ')} 등.`, og: [`${heads(n)}이`, '다 앉는 보드게임', n], body: board(s, n, false), data: data(n, false), n }));
  if (s.week) { for (const g of s.games) out.push(game(s, g)); for (const x of s.week.questions) out.push(question(s, x)); }
  return out;
}
