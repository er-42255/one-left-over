import { Resvg } from '@resvg/resvg-js';
import { fileURLToPath } from 'node:url';
import { esc } from './pages.ts';
const font = fileURLToPath(new URL('../fonts/DoHyeon-Regular.ttf', import.meta.url)), C = ['#2B57A5', '#D2402F', '#2F7D4F', '#C9558A', '#26231F'];
/** 1200x630. 상 둘레에 앉는 사람 수만큼 방석을 놓고 한 명은 밖에 세운다. */
export function og([a, b, n]: [string, string, number]): Buffer {
  const X = 900, Y = 300, R = 165, k = Math.min(n, 10), s = k > 8 ? 74 : 92;
  const seat = (x: number, y: number, t: number, i: number) => `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="16" fill="${C[i % 5]}" transform="rotate(${t} ${x} ${y})"/>`;
  const ring = Array.from({ length: k }, (_, i) => { const t = -90 + i * 360 / k, r = t * Math.PI / 180; return seat(X + Math.cos(r) * (R + s / 2 + 8), Y + Math.sin(r) * (R + s / 2 + 8), t + 90, i); }).join('');
  const size = Math.min(92, Math.floor(1000 / Math.max(a.length, b.length)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#F4BE2E"/>${ring}<circle cx="${X}" cy="${Y}" r="${R}" fill="#6E2A1C"/><circle cx="${X}" cy="${Y}" r="${R - 14}" fill="none" stroke="#A9553C" stroke-width="4"/>${seat(545, 545, 12, k)}<g font-family="Do Hyeon" fill="#26231F"><text x="64" y="190" font-size="${size}">${esc(a)}</text><text x="64" y="${190 + size * 1.2}" font-size="${size}">${esc(b)}</text><text x="64" y="570" font-size="32">한 명이 남는다   출처: GenRank.com</text></g></svg>`;
  return new Resvg(svg, { font: { fontFiles: [font], loadSystemFonts: false, defaultFontFamily: 'Do Hyeon' } }).render().asPng();
}
