import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { NAME, pages, wrong, type Site } from './pages.ts';
import { boxes, join } from './shelf.ts';
import type { Week } from './types.ts';

export async function build({ weeks = 'data/weeks', out = 'dist', url = process.env.SITE_URL ?? 'http://localhost:4710/', images = true } = {}) {
  url = url.replace(/\/*$/, '/');
  const last = existsSync(weeks) ? readdirSync(weeks).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort().at(-1) : undefined;
  const week: Week | null = last ? JSON.parse(readFileSync(`${weeks}/${last}`, 'utf8')) : null;
  const s: Site = week ? { url, week, ...join(week) } : { url, week, games: boxes.map((b) => ({ ...b, n: 0, from: [], said: [] })), loose: [] };
  rmSync(out, { recursive: true, force: true }); mkdirSync(`${out}/og`, { recursive: true });
  const all = pages(s), draw = images ? (await import('./og.ts')).og : null;
  for (const p of all) { mkdirSync(`${out}/${p.path}`, { recursive: true }); writeFileSync(`${out}/${p.path}index.html`, p.html); if (draw) writeFileSync(`${out}/og/${p.path.replaceAll('/', '-').replace(/-$/, '') || 'home'}.png`, draw(p.og)); }
  for (const f of ['main', 'seat']) writeFileSync(`${out}/${f}.js`, stripTypeScriptTypes(readFileSync(`browser/${f}.ts`, 'utf8')).replaceAll("./seat.ts'", "./seat.js'"));
  for (const f of ['bang.css', 'icon.svg']) cpSync(`browser/${f}`, `${out}/${f}`);
  for (const f of readdirSync('fonts').filter((x) => x.endsWith('.woff2'))) cpSync(`fonts/${f}`, `${out}/${f}`);
  writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\nSitemap: ${url}sitemap.xml\n`);
  writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.map((p) => `<url><loc>${url}${p.path}</loc>${week ? `<lastmod>${week.week}</lastmod>` : ''}</url>`).join('')}</urlset>\n`);
  writeFileSync(`${out}/404.html`, `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>빈자리 | ${NAME}</title><link rel="stylesheet" href="${url}bang.css"><main class="page"><h1>여기는 빈자리다</h1><p>이번 주 답에서 빠진 게임일 수 있다. <a href="${url}">상으로 돌아가기</a></p></main></html>`);
  return { pages: all, site: s };
}
if (import.meta.main) {
  const { pages: p, site: s } = await build(); const said = s.games.flatMap((g) => g.said).length, bad = s.games.flatMap(wrong).length;
  console.log(s.week ? `${s.week.week} 주. 쪽 ${p.length}개, 상자 있는 게임 ${s.games.length}개, 없는 이름 ${s.loose.length}개. 인원을 적은 답 ${said}개 가운데 상자와 다른 것 ${bad}개.` : `받은 답이 없어 상자 ${s.games.length}개로만 만들었다.`);
  if (s.loose.length) console.log('상자 없음:', s.loose.map((l) => `${l.name} ${l.n}`).join(', '));
}
