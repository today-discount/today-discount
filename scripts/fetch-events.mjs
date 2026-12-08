// 브랜드 공식 이벤트 페이지를 읽어 src/data/events.json 을 만듭니다.
// 실행: node scripts/fetch-events.mjs   (Node 18+, 추가 패키지 없음)
// 새 브랜드 추가: 아래 BRANDS 에 항목을 하나 더하고 fetchXxx 함수를 만들면 됩니다.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/events.json');
const UA = 'Mozilla/5.0 (compatible; today-discount-bot)';

async function getText(url, charset = 'utf-8') {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return new TextDecoder(charset).decode(await res.arrayBuffer());
}

/** '2026.12.04' / '2026-12-04' -> '2026-12-04'. 2099년 이후는 "상시"로 보고 null. */
function toIso(s) {
  const m = /(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/.exec(s ?? '');
  if (!m || Number(m[1]) >= 2090) return null;
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

const decode = (s) =>
  s.replace(/&#8203;|​/g, '').replace(/&amp;/g, '&').replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// ── 도미노피자 (EUC-KR). 목록에는 행사명만, 기간은 상세 페이지 meta 에 있음 ──
async function fetchDominos() {
  const base = 'https://web.dominos.co.kr/event';
  const html = await getText(`${base}/list?gubun=E0200`, 'euc-kr');
  const items = [
    ...html.matchAll(/goViewHtml\('\d+','(\d+)','[^']*','E0200'\);[\s\S]*?data-src="([^"]*)"[^>]*alt="([^"]*)"/g),
  ];
  const seen = new Set();
  const events = [];
  for (const [, seq, image, alt] of items) {
    if (seen.has(seq)) continue;
    seen.add(seq);
    const url = `${base}/viewHtml?seq=${seq}&gubun=E0200`;
    let start = null;
    let end = null;
    try {
      const detail = await getText(url, 'euc-kr');
      const m = /og:description" content="[^"|]*\|\s*(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})/.exec(detail);
      if (m) [start, end] = [m[1], toIso(m[2])];
    } catch {
      /* 기간만 비워 둠 */
    }
    events.push({ title: decode(alt), start, end, url, image });
  }
  return events;
}

// ── 교촌치킨. 목록에 행사명·기간이 함께 있음 ──
async function fetchKyochon() {
  const base = 'https://www.kyochon.com/event';
  const events = [];
  const seen = new Set();
  for (let page = 1; page <= 5; page++) {
    const html = await getText(`${base}/ing.asp?page=${page}`);
    const images = new Map(
      [...html.matchAll(/<a href="ing_view\.asp\?event_seq=(\d+)"><img src="([^"]+)"/g)].map(([, s, src]) => [
        s,
        new URL(encodeURI(decode(src)), 'https://www.kyochon.com/event/').href,
      ]),
    );
    const found = [
      ...html.matchAll(/<dt><a href="ing_view\.asp\?event_seq=(\d+)">([^<]*)<\/a><\/dt>\s*<dd>[^<]*?(\d{4}-\d{2}-\d{2})\s*~\s*(\d{4}-\d{2}-\d{2})/g),
    ];
    let added = 0;
    for (const [, seq, title, start, end] of found) {
      if (seen.has(seq)) continue;
      seen.add(seq);
      added++;
      events.push({
        title: decode(title),
        start,
        end: toIso(end),
        // PC 주소는 폰 브라우저에서 교촌 홈으로 튕겨서, 폰용 주소로 연결한다
        url: `https://m.kyochon.com/event/event_view?event_seq=${seq}&event_kind=1`,
        image: images.get(seq) ?? null,
      });
    }
    if (added === 0) break;
  }
  return events;
}

// ── 굽네치킨. JSON API ──
async function fetchGoobne() {
  const res = await fetch('https://www.goobne.co.kr/brd/event/srch_list_p', {
    method: 'POST',
    headers: { 'User-Agent': UA, 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventGb: 'now_date', use_yn: 'Y', pageNum: 1, listCnt: 50, cont10: 'PC' }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`goobne -> HTTP ${res.status}`);
  const json = await res.json();
  return (json.result?.brdList ?? []).map((b) => ({
    title: decode(String(b.title)),
    start: toIso(b.s_time),
    end: toIso(b.e_time),
    url: `https://www.goobne.co.kr/brd/event/view_p?seq=${encodeURIComponent(b.seq)}`,
    image: b.file01 ? new URL(b.file01, 'https://www.goobne.co.kr').href : null,
  }));
}

const BRANDS = [
  { id: 'dominos', name: '도미노피자', category: 'pizza', officialUrl: 'https://web.dominos.co.kr/event/list?gubun=E0200', fetch: fetchDominos },
  { id: 'kyochon', name: '교촌치킨', category: 'chicken', officialUrl: 'https://m.kyochon.com/event/event_list', fetch: fetchKyochon },
  { id: 'goobne', name: '굽네치킨', category: 'chicken', officialUrl: 'https://www.goobne.co.kr/brd/event/list_p', fetch: fetchGoobne },
];

/** 행사명으로 신메뉴 소식인지 할인/혜택인지 나눈다. 새 키워드는 여기에 추가. */
const NEW_WORDS = /신제품|신메뉴|신상|NEW|출시|Coming soon|런칭|론칭/i;
const classify = (title) => (NEW_WORDS.test(title) ? "new" : "deal");

const kstToday = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

async function main() {
  let previous = { brands: [] };
  try {
    previous = JSON.parse(await readFile(OUT, 'utf8'));
  } catch {
    /* 첫 실행 */
  }
  const today = kstToday();
  const brands = [];
  let anyOk = false;

  for (const b of BRANDS) {
    const { fetch: run, ...meta } = b;
    try {
      const all = await run();
      // 이미 끝난 이벤트는 제외하고, 끝나는 날이 빠른 순으로 정렬 (기간 없음은 뒤로)
      const events = all
        .filter((e) => !e.end || e.end >= today)
        .sort((a, c) => (a.end ?? '9999').localeCompare(c.end ?? '9999'));
      if (events.length === 0) throw new Error('이벤트를 하나도 찾지 못함(페이지 구조 변경 의심)');
      brands.push({ ...meta, ok: true, events: events.map((e) => ({ ...e, kind: classify(e.title) })) });
      anyOk = true;
      console.log(`✔ ${b.name}: ${events.length}건`);
    } catch (err) {
      console.error(`✘ ${b.name}: ${err.message}`);
      const old = previous.brands?.find((p) => p.id === b.id);
      brands.push({ ...meta, ok: false, events: old?.events ?? [] });
    }
  }

  if (!anyOk) {
    console.error('모든 브랜드 수집 실패 - 기존 파일을 유지합니다.');
    process.exit(1);
  }
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ updatedAt: new Date().toISOString(), brands }, null, 2) + '\n');
}

main();
