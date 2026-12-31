/** 누가 앉고 누가 남는지. 서버에서 쪽을 만들 때와 브라우저에서 같이 쓴다. */
export type Play = { id: string; name: string; min: number; max: number; age: number | null; minutes: number; n: number };
export const ADULT = 14;
export type Mode = 'one' | 'two' | 'pair';
export type Fit = { ok: true } | { ok: false; why: 'over' | 'under' | 'young'; left: number };

export function fit(g: Play, ages: number[]): Fit {
  if (ages.length > g.max) return { ok: false, why: 'over', left: ages.length - g.max };
  if (ages.length < g.min) return { ok: false, why: 'under', left: g.min - ages.length };
  const young = ages.filter((a) => g.age !== null && a < g.age).length;
  return young ? { ok: false, why: 'young', left: young } : { ok: true };
}

/** 상마다 앉는 사람(ages 의 자리 번호). pair 에서는 막내가 어른과 한편이라 자리를 차지하지 않는다. */
export function tables(ages: number[], mode: Mode): { seats: number[]; with?: [number, number] }[] {
  const all = ages.map((_, i) => i);
  if (mode === 'two' && ages.length >= 4) {
    const line = [...all].sort((a, b) => ages[a] - ages[b]), half = Math.floor(ages.length / 2);
    const kids = line.filter((i) => ages[i] < ADULT), grown = line.filter((i) => ages[i] >= ADULT);
    const first = grown.length ? [...kids.slice(0, half - 1), grown[0]] : line.slice(0, half);   // 어린 쪽 상에도 어른 한 명
    for (const i of line) if (first.length < half && !first.includes(i)) first.push(i);
    return [{ seats: first.sort((a, b) => a - b) }, { seats: all.filter((i) => !first.includes(i)) }];
  }
  if (mode === 'pair') {
    const baby = all.reduce((a, b) => (ages[b] < ages[a] ? b : a)), big = all.find((i) => ages[i] >= ADULT);
    if (ages[baby] < ADULT && big !== undefined && ages.length >= 3) return [{ seats: all.filter((i) => i !== baby), with: [big, baby] }];
  }
  return [{ seats: all }];
}

export const GAP = 5;   // 판을 바꾸는 시간(분)
/** 저녁 차례. 많이 권한 순서로 담되 시간을 넘기지 않고, 해 본 게임은 맨 뒤로 민다. 짧은 판으로 시작해 긴 판을 가운데 둔다. */
export function evening(games: Play[], ages: number[], minutes: number, done: string[] = [], skip: string[] = []): Play[] {
  const can = games.filter((g) => fit(g, ages).ok && !skip.includes(g.id)).map((g, i) => [g, i + (done.includes(g.id) ? 1000 : 0)] as const).sort((a, b) => a[1] - b[1]).map(([g]) => g);
  const got: Play[] = []; let used = 0;
  for (const g of can) { const more = g.minutes + (got.length ? GAP : 0); if (got.length < 3 && used + more <= minutes) { got.push(g); used += more; } }
  const s = [...got].sort((a, b) => a.minutes - b.minutes); return s.length === 3 ? [s[0], s[2], s[1]] : s;
}
export const total = (p: Play[]) => p.reduce((s, g) => s + g.minutes, 0) + Math.max(0, p.length - 1) * GAP;
const N = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
export const heads = (n: number) => (N[n] ? `${N[n]} 명` : `${n}명`);
export const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : /[013678]$/.test(w) ? a : b); };
export const range = (g: { min: number; max: number }) => (g.min === g.max ? heads(g.max) : `${g.min}~${g.max}명`);
export function verdict(g: Play, ages: number[]): string {
  const f = fit(g, ages); if (f.ok) return '다 앉는다';
  return f.why === 'over' ? `${heads(f.left)}이 남는다` : f.why === 'under' ? `${heads(f.left)}이 모자란다` : `만 ${g.age}세부터`;
}
