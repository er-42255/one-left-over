import { ADULT, evening, fit, GAP, heads, josa, range, tables, total, verdict, type Mode, type Play } from './seat.ts';
type Data = { games: Play[]; ages: number[]; up: string; show: string | null };
const D: Data = JSON.parse(document.getElementById('d')!.textContent!), $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const keep = <T>(k: string, v?: T): T | null => { try { if (v === undefined) return JSON.parse(localStorage.getItem('bang.' + k)!); localStorage.setItem('bang.' + k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저 */ } return null; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const q = new URLSearchParams(location.search), given = (q.get('a') ?? '').split('.').map(Number).filter((n) => n >= 3 && n <= ADULT);
let ages = given.length >= 2 && given.length <= 10 ? given : (document.body.dataset.n ? D.ages : keep<number[]>('ages') ?? D.ages);
let mode = (['one', 'two', 'pair'] as Mode[]).find((m) => m === q.get('m')) ?? 'one', mins = [30, 60, 120].includes(Number(q.get('t'))) ? Number(q.get('t')) : 60, at = q.get('s') ?? '19:30';
let on: string | null = D.show, skip: string[] = [], done = keep<string[]>('done') ?? [];
const nan = (a: number) => (a >= ADULT ? '어른' : `${a}살`), byId = (id: string | null) => D.games.find((g) => g.id === id);

/* 상 둘레 방석. 못 앉는 사람은 상에서 밀려나 벽 쪽에 선다. */
const cushions: HTMLElement[] = [];
function cushion(i: number): HTMLElement {
  if (cushions[i]) return cushions[i];
  const e = document.createElement('label'); e.className = `who c${i % 5}`;
  e.innerHTML = `<b></b><select aria-label="${i + 1}번째 사람 나이">${Array.from({ length: ADULT - 2 }, (_, k) => ADULT - k).map((a) => `<option value="${a}">${a >= ADULT ? '어른 (만 14세부터)' : `만 ${a}세`}</option>`).join('')}</select>`;
  e.querySelector('select')!.onchange = (ev) => { ages[i] = Number((ev.target as HTMLSelectElement).value); on = null; save(); draw(); };
  $('floor').append(e); return (cushions[i] = e);
}
function out(g: Play | undefined, seats: number[]): Set<number> {
  if (!g) return new Set();
  const young = seats.filter((i) => g.age !== null && ages[i] < g.age), rest = seats.filter((i) => !young.includes(i));
  return new Set([...young, ...rest.slice(g.max)]);
}
function floor(plans: Play[][]) {
  const f = $('floor'), W = f.clientWidth, H = f.clientHeight, tb = tables(ages, mode), two = tb.length === 2, tops = $('tops'); tops.replaceChildren();
  const small = W < 480, crowd = tb.reduce((k, t) => k + out(byId(on), t.seats).size, 0) > 4, c = small ? (two ? 42 : crowd ? 44 : 58) : two ? 64 : 76;
  f.style.setProperty('--c', `${c}px`); f.classList.toggle('two', two);
  const room = Math.min(H * 0.5, two ? W / 4 : W / 2) - c / 2 - 4, r = Math.min(room - c / 2 - 2 - (crowd ? 22 : 0), two ? 130 : 190); let standing = 0;
  tb.forEach((t, k) => {
    const x = two ? W * (k ? 0.75 : 0.25) : W / 2, y = H * 0.5, g = byId(on) ?? plans[k][0], gone = out(g, t.seats), sit = t.seats.filter((i) => !gone.has(i));
    const top = document.createElement('div'); top.className = 'top'; top.style.cssText = `left:${x}px;top:${y}px;width:${2 * r}px;height:${2 * r}px`;
    top.innerHTML = g ? `<span class="box"><b>${esc(g.name)}</b><i>${range(g)}</i></span>` : '<span class="none">올릴 게임이 없다</span>'; tops.append(top);
    sit.forEach((i, j) => {
      const a = -Math.PI / 2 + (j + (two ? 0.5 : 0)) * 2 * Math.PI / sit.length, e = cushion(i), d = r + c / 2 + 2;
      put(e, x + Math.cos(a) * d, y + Math.sin(a) * d, false); e.style.setProperty('--turn', `${a + Math.PI / 2}rad`);
      if (t.with?.[0] === i) { const b = cushion(t.with[1]); put(b, x + Math.cos(a) * (d + 4) - Math.sin(a) * c * 0.8, y + Math.sin(a) * (d + 4) + Math.cos(a) * c * 0.8, false); b.classList.add('lap'); }
    });
    for (const i of gone) { const e = cushion(i), s = standing++; put(e, c / 2 + 8 + (s % 2 ? W - c - 16 : 0), H - c / 2 - 8 - Math.floor(s / 2) * (c + 6), true); }
  });
  cushions.forEach((e, i) => { e.hidden = i >= ages.length; if (i < ages.length) { e.querySelector('b')!.textContent = nan(ages[i]); e.querySelector('select')!.value = String(ages[i]); } });
}
const put = (e: HTMLElement, x: number, y: number, up: boolean) => { e.classList.remove('lap'); e.classList.toggle('up', up); e.style.left = `${x}px`; e.style.top = `${y}px`; };

const clock = (m: number) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}시${m % 60 ? ` ${m % 60}분` : ''}`; };
const start = () => { const [h, m] = at.split(':').map(Number); return h * 60 + m; };
const names = (seats: number[]) => { const big = seats.filter((i) => ages[i] >= ADULT).length, kids = seats.filter((i) => ages[i] < ADULT).map((i) => ages[i]).sort((a, b) => b - a).map((a) => `${a}살`); return [big ? `어른 ${big}` : '', ...kids].filter(Boolean).join(', '); };
const party = () => tables(ages, mode).map((t) => ({ t, plan: evening(D.games, t.seats.map((i) => ages[i]), mins, done, skip) }));

function draw() {
  if (mode === 'two' && ages.length < 4) mode = 'one';
  const ps = party(), n = ages.length, g = byId(on), whole = tables(ages, mode), pairOk = tables(ages, 'pair')[0].with !== undefined;
  $('n').textContent = `${n}명`; $<HTMLButtonElement>('less').disabled = n <= 2; $<HTMLButtonElement>('more').disabled = n >= 10;
  floor(ps.map((p) => p.plan));
  const say = $('say');
  if (g) {
    const f = whole.map((t) => ({ t, v: fit(g, t.seats.map((i) => ages[i])) })), bad = f.find((x) => !x.v.ok);
    say.innerHTML = `<b>${esc(josa(g.name, '은', '는'))} ${range(g)}${g.age ? `, 만 ${g.age}세부터` : ''}.</b> ${bad ? (bad.v.ok ? '' : bad.v.why === 'young' ? `${heads(bad.v.left)}이 아직 어리다.` : `${verdict(g, bad.t.seats.map((i) => ages[i]))}.`) : `${heads(n)}이 다 앉는다.`} <span>AI 답 ${g.n}개가 권했다.</span>`;
  } else say.innerHTML = ps.every((p) => p.plan.length) ? `<b>${mode === 'two' ? '상 두 개에 ' : ''}${heads(n)}이 다 앉았다.</b>` : '<b>이 자리에 맞는 게임이 없다.</b> 상을 나누거나 막내를 어른과 한편으로 묶어 본다.';
  const b = (m: Mode, t: string, can = true) => (can ? `<button type="button" data-m="${m}" aria-pressed="${mode === m}">${t}</button>` : '');
  $('modes').innerHTML = b('one', '한 상에 모두') + b('two', '상 하나 더 펴기', n >= 4) + b('pair', '막내는 어른과 한편', pairOk);
  $('plan').innerHTML = ps.map(({ t, plan }, k) => {
    let m = start();
    const li = plan.map((p, i) => { const s = m; m += p.minutes + GAP; return `<li><time>${clock(s)}</time><div><button type="button" class="g" data-on="${p.id}">${esc(p.name)}</button><span>${p.minutes}분${done.includes(p.id) ? ', 전에 해 봄' : ''}</span></div><button type="button" class="s" data-skip="${p.id}" aria-label="${esc(p.name)} 빼고 다른 게임으로">집에 없다</button></li>`; }).join('');
    return `<section>${ps.length > 1 ? `<h3>${k ? '둘째' : '첫째'} 상 <span>${names(t.seats)}</span></h3>` : ''}${plan.length ? `<ol>${li}</ol><p class="end">${clock(start() + total(plan))}에 끝난다</p>` : '<p class="end">시간과 나이에 맞는 게임이 없다.</p>'}</section>`;
  }).join('') + (skip.length ? `<p class="end"><button type="button" class="s" id="again">뺀 게임 ${skip.length}개 되돌리기</button></p>` : '');
  $('acts').hidden = !ps.some((p) => p.plan.length);
  $('left').textContent = head(whole);
  document.querySelectorAll<HTMLElement>('#games li').forEach((li) => {
    const x = byId(li.dataset.id!)!, all = whole.map((t) => t.seats.map((i) => ages[i])), bad = all.find((a) => !fit(x, a).ok), dots = li.querySelector('.dots')!;
    li.classList.toggle('no', !!bad); li.querySelector('.v')!.textContent = verdict(x, bad ?? all[0]);
    dots.innerHTML = Array.from({ length: Math.max(n, 1) }, (_, i) => `<i class="${i < x.max * whole.length ? '' : 'x'}"></i>`).join('');
    li.querySelector('button')!.setAttribute('aria-pressed', String(on === x.id));
  });
  history.replaceState(null, '', `?${new URLSearchParams({ a: ages.join('.'), t: String(mins), s: at, ...(mode === 'one' ? {} : { m: mode }) })}`);
}
/* 가장 많이 권한 열 개만 센다. 한 상에 모두 앉을 때의 이야기다. */
function head(w: { seats: number[] }[]) {
  const t = D.games.slice(0, 10), k = t.filter((g) => w.every((x) => fit(g, x.seats.map((i) => ages[i])).ok)).length;
  return `많이 권한 ${t.length}개 가운데 우리 식구에게 맞는 건 ${k ? `${k}개` : '없다'}`;
}
const save = () => { keep('ages', ages); };

$('less').onclick = () => { ages = ages.slice(0, -1); on = null; save(); draw(); };
$('more').onclick = () => { ages = [...ages, ADULT]; on = null; save(); draw(); };
$('mins').onchange = (e) => { mins = Number((e.target as HTMLInputElement).value); draw(); };
$<HTMLInputElement>('at').onchange = (e) => { at = (e.target as HTMLInputElement).value || at; draw(); };
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-m],[data-on],[data-skip],#again'); if (!b) return;
  if (b.dataset.m) { mode = b.dataset.m as Mode; on = null; } else if (b.dataset.on) { on = on === b.dataset.on && b.closest('#games') ? null : b.dataset.on; if (b.closest('#games')) $('floor').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } else if (b.dataset.skip) { skip.push(b.dataset.skip); on = null; } else skip = [];
  draw();
});
const text = () => { const ps = party(), two = ps.length > 1; return `오늘 ${clock(start())} 보드게임. ${ps.map(({ t, plan }, k) => `${two ? `${k ? '둘째' : '첫째'} 상(${names(t.seats)}) ` : ''}${plan.map((p) => p.name).join(' → ') || '쉬기'}`).join(' / ')}. ${clock(start() + Math.max(...ps.map((p) => total(p.plan))))}에 끝. ${location.href}`; };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(text()); $('did').textContent = '복사했다. 가족 단톡방에 붙여 넣으면 된다.'; } catch { $('did').textContent = text(); } };
$('played').onclick = () => { done = [...new Set([...done, ...party().flatMap((p) => p.plan.map((g) => g.id))])]; keep('done', done); on = null; draw(); $('did').innerHTML = '적어 뒀다. 다음에는 안 해 본 게임부터 고른다. <button type="button" class="s" id="forget">적은 것 지우기</button>'; $('forget').onclick = () => { done = []; keep('done', done); $('did').textContent = '지웠다.'; draw(); }; };
let size = ''; new ResizeObserver(() => { const f = $('floor'), s = `${f.clientWidth}x${f.clientHeight}`; if (s !== size) { if (size) floor(party().map((p) => p.plan)); else draw(); size = s; } }).observe($('floor'));
$<HTMLInputElement>('at').value = at; document.querySelector<HTMLInputElement>(`#mins [value="${mins}"]`)!.checked = true;
if (given.length || (!document.body.dataset.n && keep('ages'))) on = null;
