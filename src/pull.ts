import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { pull, Stopped } from './genrank.ts';
const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY 가 없다. 아무것도 받지 않았다.'); process.exit(2); }
try {
  const got = await pull(key, process.env.GENRANK_API_BASE ? { base: process.env.GENRANK_API_BASE } : {}), dir = process.env.WEEKS_DIR ?? 'data/weeks';
  if (!got) console.log('이번 주 답이 아직 없다.');
  else if (existsSync(`${dir}/${got.week}.json`)) console.log(`${got.week} 주는 이미 받았다.`);
  else { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/${got.week}.json`, JSON.stringify(got, null, 1) + '\n'); console.log(`${got.week} 주, 질문 ${got.questions.length}개를 받았다.`); }
} catch (e) { if (!(e instanceof Stopped)) throw e; console.error(e.message); process.exitCode = 1; }
