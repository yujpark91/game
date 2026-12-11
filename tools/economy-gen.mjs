// 경제 표 생성기 + 90일 시뮬레이터 (개발용). 게임은 여기서 뽑은 고정값(src/economy.ts)만 읽는다.
// 사용: node tools/economy-gen.mjs        → 표와 시뮬레이션 요약 출력
//       node tools/economy-gen.mjs --emit  → src/economy.tables.ts 용 배열 출력
export const P = {
  days: 90,
  levels: 100,
  // 가게 수입 (초당 G): L레벨 = round(r1 * L^rExp)
  r1: 2, rExp: 1.1,
  // 집 레벨 1당 모든 가게 수입 +1%
  houseBonus: 0.01,
  // 집 업그레이드 토큰: L→L+1
  houseTokenBase: 1, houseTokenSpan: 11, houseTokenExp: 2,
  // 집 업그레이드 골드: 가게 수입 하루치 기준 회수일
  houseGoldPayback: 3,
  // 가게 업그레이드 골드: 한계 수입 대비 회수일 (초반 → 후반)
  storePbStart: 1.2, storePbEnd: 9, storePbExp: 1.5,
  // 가게 건설 (2번째 가게부터). 토큰, 골드
  storeBuildTokens: [3, 4, 4, 5, 6, 6, 7, 8, 9, 10, 11],
  storeBuildGold: [400e3, 700e3, 1.2e6, 2e6, 3.2e6, 5e6, 8e6, 12e6, 18e6, 26e6, 36e6],
  // 땅
  plots: 100,
  landBase: 250e3, landStep: 1.03, landDevExp: 0.8, startDaily: 172800,
  contractEvery: 5, // n번째 땅의 계약서 = 1 + floor(n/5)
};

export const SEC = 86400;
const round2 = (x, k) => { const m = Math.pow(10, Math.max(0, String(Math.round(x)).length - k)); return Math.round(x / m) * m; };

export function buildTables(p = P) {
  const L = p.levels;
  const income = [0]; // income[L] 초당 G (1..100)
  for (let l = 1; l <= L; l++) income.push(Math.round(p.r1 * Math.pow(l, p.rExp)));
  const houseTokens = [0], houseGold = [0], storeGold = [0];
  for (let l = 1; l < L; l++) {
    houseTokens.push(Math.max(1, Math.round(p.houseTokenBase + p.houseTokenSpan * Math.pow(l / (L - 1), p.houseTokenExp))));
    const marginal = p.r1 * (Math.pow(l + 1, p.rExp) - Math.pow(l, p.rExp)) * SEC; // 수입 1레벨 증가분(하루). 반올림 전 값으로 계산해야 표가 매끄럽다
    const pb = p.storePbStart + (p.storePbEnd - p.storePbStart) * Math.pow(l / (L - 1), p.storePbExp);
    storeGold.push(round2(marginal * pb, 3));
    // 집: 가게 수입 전체(대략 레벨 l 기준 3~4개 가게)의 +1% 를 3일 회수 기준
    houseGold.push(round2(income[Math.min(l + 1, L)] * 4 * SEC * p.houseBonus * p.houseGoldPayback * 2.5, 3));
  }
  const landPrice = [], landContracts = [];
  for (let n = 0; n < p.plots; n++) {
    landPrice.push(round2(p.landBase * Math.pow(p.landStep, n), 3));
    landContracts.push(1 + Math.floor(n / p.contractEvery));
  }
  return { income, houseTokens, houseGold, storeGold, landPrice, landContracts };
}

// ---- 시뮬레이터: 하루 1번 접속해서 수령, 토큰·골드·계약서를 쓴다 ----
export function simulate(t, p = P, diligence = 1, opts = {}) {
  const tokensPerDay = 6 * diligence, contractsPerDay = 6 * diligence;
  let tokens = 0, gold = 5e6, contracts = 2, house = 1, stores = [1], plotsBought = 0, landSpent = 0;
  const log = [];
  for (let d = 1; d <= p.days; d++) {
    // 수령 (24시간 한도)
    const mult = 1 + p.houseBonus * (house - 1);
    gold += stores.reduce((s, lv) => s + t.income[lv], 0) * SEC * mult;
    tokens += tokensPerDay; contracts += contractsPerDay;
    // 토큰 소비: 가게 건설 우선(수입이 늘수록 이득) 후 집
    let progress = true;
    while (progress) {
      progress = false;
      const sIdx = stores.length - 1;
      const wantStore = stores.length < 1 + p.storeBuildTokens.length && stores.length < (opts.maxStores ?? 99);
      if (wantStore && tokens >= p.storeBuildTokens[sIdx] && gold >= p.storeBuildGold[sIdx] && (opts.storeFirst ?? true) && stores.length <= 2 + Math.floor(house / 12)) {
        tokens -= p.storeBuildTokens[sIdx]; gold -= p.storeBuildGold[sIdx]; stores.push(1); progress = true; continue;
      }
      if (house < p.levels && tokens >= t.houseTokens[house] && gold >= t.houseGold[house]) {
        tokens -= t.houseTokens[house]; gold -= t.houseGold[house]; house++; progress = true; continue;
      }
    }
    // 골드 소비: 가게 업그레이드(집 레벨이 상한) → 남는 돈의 일부로 땅
    let up = true;
    while (up) {
      up = false;
      let best = -1, bestRatio = 0;
      stores.forEach((lv, i) => {
        if (lv >= house || lv >= p.levels) return;
        const cost = t.storeGold[lv];
        const gain = t.income[lv + 1] - t.income[lv];
        if (cost <= gold && gain / cost > bestRatio) { bestRatio = gain / cost; best = i; }
      });
      if (best >= 0) { gold -= t.storeGold[stores[best]]; stores[best]++; up = true; }
    }
    const daily = () => stores.reduce((s2, lv) => s2 + t.income[lv], 0) * SEC * (1 + p.houseBonus * (house - 1));
    const dev = () => Math.pow(Math.max(1, daily() / p.startDaily), p.landDevExp);
    while (plotsBought < p.plots && contracts >= t.landContracts[plotsBought] && gold >= t.landPrice[plotsBought] * dev()) {
      const price = t.landPrice[plotsBought] * dev();
      contracts -= t.landContracts[plotsBought]; gold -= price; landSpent += price; plotsBought++;
    }
    if ([1, 3, 7, 14, 30, 45, 60, 75, 90].includes(d)) log.push({ d, house, stores: stores.map((x) => x).join('/'), plots: plotsBought, gold: Math.round(gold / 1e6) + 'M', tokens: +tokens.toFixed(0), contracts: Math.round(contracts), dailyIncome: Math.round(stores.reduce((s, lv) => s + t.income[lv], 0) * SEC * mult / 1e6) + 'M' });
  }
  return { log, final: { house, stores, plotsBought, gold, tokens, contracts, landSpent } };
}

function emit() {
  const t = buildTables();
  const NL = '\n';
  const rows = (a) => {
    const out = [];
    for (let i = 0; i < a.length; i += 5) out.push('  ' + a.slice(i, i + 5).join(', ') + ',');
    return out.join(NL);
  };
  const arr = (name, a, doc) => `/** ${doc} */${NL}export const ${name}: readonly number[] = [${NL}${rows(a)}${NL}];${NL}`;
  return [
    '// 자동 생성 파일 — 직접 고치지 말고 tools/economy-gen.mjs 의 값을 바꾼 뒤 `node tools/economy-gen.mjs --emit` 로 다시 만든다.',
    '// 게임은 아래 고정값만 읽는다. (90일 기준 시뮬레이션으로 맞춘 값)',
    '',
    arr('STORE_INCOME', t.income.slice(1), '가게 수입(초당 G). 인덱스 0 = 1레벨 … 99 = 100레벨'),
    arr('STORE_UPGRADE_GOLD', t.storeGold.slice(1), '가게 업그레이드 골드. 인덱스 i = (i+1)레벨 → (i+2)레벨'),
    arr('HOUSE_UPGRADE_TOKENS', t.houseTokens.slice(1), '집 업그레이드 주요 토큰. 인덱스 i = (i+1)레벨 → (i+2)레벨'),
    arr('HOUSE_UPGRADE_GOLD', t.houseGold.slice(1), '집 업그레이드 골드. 인덱스 i = (i+1)레벨 → (i+2)레벨'),
    arr('STORE_BUILD_TOKENS', P.storeBuildTokens, '가게 건설 토큰. 인덱스 0 = 2번째 가게 … 10 = 12번째 가게 (1번째는 시작할 때 있음)'),
    arr('STORE_BUILD_GOLD', P.storeBuildGold, '가게 건설 골드. 인덱스는 위와 같음'),
    arr('LAND_BASE_PRICE', t.landPrice, '땅 기본가(G). 인덱스 n = 내가 n개를 이미 샀을 때 사는 (n+1)번째 땅'),
    arr('LAND_CONTRACTS', t.landContracts, '땅 한 칸에 필요한 토지 계약서. 인덱스는 위와 같음'),
  ].join(NL);
}

if (process.argv.includes('--emit')) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(new URL('../src/economy.tables.ts', import.meta.url), emit());
  console.log('src/economy.tables.ts 생성 완료');
} else if (process.argv[1]?.endsWith('economy-gen.mjs')) {
  const t = buildTables();
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  console.log('집 토큰 합계(1→100):', sum(t.houseTokens), '/ 하루 6개×90일 = 540');
  console.log('가게 건설 토큰 합계(2~12번째):', sum(P.storeBuildTokens));
  console.log('땅 계약서 합계(100개):', sum(t.landContracts));
  for (const dil of [1, 0.7]) {
    const r = simulate(t, P, dil);
    console.log('\n== 성실도', dil);
    console.table(r.log);
    console.log(r.final);
  }
}
