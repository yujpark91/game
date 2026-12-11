// 경제 규칙. 화면·저장과 무관한 순수 계산만 둔다 (그래서 따로 테스트할 수 있다).
// 표 값은 economy.tables.ts (3개월 = 90일 기준으로 시뮬레이션해서 맞춘 고정값).
import {
  STORE_INCOME, STORE_UPGRADE_GOLD, HOUSE_UPGRADE_TOKENS, HOUSE_UPGRADE_GOLD,
  STORE_BUILD_TOKENS, STORE_BUILD_GOLD, LAND_BASE_PRICE, LAND_CONTRACTS,
} from './economy.tables';

// ---------- 기본 상수 ----------
export const MAX_LEVEL = 100;
export const MAX_STORES = 12;                 // 가게는 최대 12채 (시작할 때 1채 있음)
export const MAX_PLOTS = LAND_BASE_PRICE.length; // 살 수 있는 땅 100칸
export const TOKENS_PER_MAIN = 2;             // 주요 할 일 1개 완료 = 토큰 2 → 하루 최대 6
export const MAIN_PER_DAY = 3;
export const MAIN_WAIT_MIN = 10;             // 주요 할 일은 계획하고 이만큼 지나야 완료할 수 있다
export const MAX_TOKENS_PER_DAY = TOKENS_PER_MAIN * MAIN_PER_DAY;
export const HOUSE_INCOME_BONUS = 0.01;       // 집 1레벨마다 모든 가게 수입 +1%
export const CAP_SECONDS = 24 * 60 * 60;      // 가게 수익은 최대 24시간 분량까지 쌓임
// 처음 지급은 일부러 적게: 큰 돈은 가게 수익과 미니게임으로 번다
export const START = { gold: 200_000, tokens: 0, contracts: 1, bombs: 0, houseLevel: 1, storeLevels: [1] as number[], plotsBought: 0 };
export const START_DAILY_INCOME = STORE_INCOME[0] * CAP_SECONDS; // 시작 직후 하루 수입 (땅값 기준점)

// 토큰을 골드로 환산한 가치 — 땅의 '투자한 가치'를 셀 때만 쓴다 (조정 가능)
export const TOKEN_GOLD_VALUE = 2_000_000;

// ---------- 레벨 표 읽기 ----------
const clampLv = (lv: number) => Math.min(MAX_LEVEL, Math.max(1, Math.floor(lv)));

export const storeIncome = (lv: number) => STORE_INCOME[clampLv(lv) - 1];

/** 집 레벨 보정까지 반영한 가게 1채의 초당 수입 */
export const storeIncomeWithHouse = (storeLv: number, houseLv: number) =>
  storeIncome(storeLv) * (1 + HOUSE_INCOME_BONUS * (clampLv(houseLv) - 1));

/** 마을 전체 초당 수입 */
export const villageRate = (houseLv: number, storeLevels: number[]) =>
  storeLevels.reduce((sum, lv) => sum + storeIncomeWithHouse(lv, houseLv), 0);

export interface Cost { tokens: number; gold: number }

/** 집 lv → lv+1 비용. 만렙이면 null */
export const houseUpgradeCost = (lv: number): Cost | null =>
  lv >= MAX_LEVEL ? null : { tokens: HOUSE_UPGRADE_TOKENS[lv - 1], gold: HOUSE_UPGRADE_GOLD[lv - 1] };

/** 가게 lv → lv+1 비용 (골드만). 만렙이거나 집 레벨을 넘으면 null */
export const storeUpgradeCost = (lv: number, houseLv: number): Cost | null =>
  lv >= MAX_LEVEL || lv >= houseLv ? null : { tokens: 0, gold: STORE_UPGRADE_GOLD[lv - 1] };

/** 이미 가게를 count채 가지고 있을 때 새로 짓는 비용. 더 못 지으면 null */
export const storeBuildCost = (count: number): Cost | null =>
  count >= MAX_STORES ? null : { tokens: STORE_BUILD_TOKENS[count - 1], gold: STORE_BUILD_GOLD[count - 1] };

/** 땅 1칸을 사는 데 드는 토지 계약서 (이미 bought칸을 샀을 때) */
export const landContracts = (bought: number) => LAND_CONTRACTS[Math.min(bought, MAX_PLOTS - 1)];

// ---------- 투자한 가치 (거래 가격 계산용) ----------
const sumTo = (arr: readonly number[], lv: number) => arr.slice(0, Math.max(0, lv - 1)).reduce((a, b) => a + b, 0);

/** 가게를 새로 지어 lv레벨까지 올리는 데 들어간 골드 + 토큰 가치. storeNo = 몇 번째 가게인지(2번째부터 건설비가 있다) */
export function storeInvested(lv: number, storeNo: number): number {
  const build = storeNo >= 2 ? STORE_BUILD_GOLD[storeNo - 2] + STORE_BUILD_TOKENS[storeNo - 2] * TOKEN_GOLD_VALUE : 0;
  return build + sumTo(STORE_UPGRADE_GOLD, lv);
}
/** 집을 lv레벨까지 올리는 데 들어간 골드 + 토큰 가치 */
export const houseInvested = (lv: number) => sumTo(HOUSE_UPGRADE_GOLD, lv) + sumTo(HOUSE_UPGRADE_TOKENS, lv) * TOKEN_GOLD_VALUE;

// ---------- 땅값: 기본가 × 마을 발전 × 하루 변동(±10%) × 호재 ----------
/** 같은 입력 → 같은 값. 새로고침해도, 친구와 같은 날 같은 땅을 봐도 가격이 같다 */
function hash01(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** 오늘이 몇 번째 날인지 (현지 날짜 기준, 같은 날이면 같은 숫자) */
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);

export const DEV_EXPONENT = 0.8;   // 마을 수입이 2배 되면 땅값은 약 1.74배
export const DAILY_SWING = 0.1;    // 하루 변동 ±10%
export const BOOM_CHANCE = 0.035;  // 하루에 호재가 시작될 확률 (약 한 달에 한 번)
export const BOOM_DAYS = 6;        // 호재 영향이 서서히 사라지는 기간
export const BOOM_MIN = 1.3, BOOM_MAX = 2.2; // 호재 첫날 땅값 배수 (+30% ~ +120%)

/** 마을 발전 지수: 하루 수입이 늘수록 땅값이 같이 오른다 */
export const devIndex = (rate: number) => Math.pow(Math.max(1, (rate * CAP_SECONDS) / START_DAILY_INCOME), DEV_EXPONENT);

/** 그날의 하루 변동 배수 (0.9 ~ 1.1), 땅 칸마다 다르다 */
export const dailyNoise = (day: number, plotNo: number) => 1 - DAILY_SWING + 2 * DAILY_SWING * hash01(`n:${day}:${plotNo}`);

/** 그날 적용되는 호재 배수 (1 = 호재 없음). 날짜만으로 정해지므로 모든 사람에게 같다 */
export function boomMultiplier(day: number): number {
  let best = 1;
  for (let k = 0; k < BOOM_DAYS; k++) {
    const start = day - k;
    if (hash01(`b:${start}`) >= BOOM_CHANCE) continue;
    const mag = BOOM_MIN + (BOOM_MAX - BOOM_MIN) * hash01(`m:${start}`);
    best = Math.max(best, 1 + (mag - 1) * (1 - k / BOOM_DAYS));
  }
  return best;
}

const round3 = (x: number) => { const m = Math.pow(10, Math.max(0, String(Math.round(x)).length - 3)); return Math.round(x / m) * m; };

export interface LandQuote { gold: number; contracts: number; boom: boolean; parts: { base: number; dev: number; noise: number; boom: number } }

/** bought칸을 이미 산 사람이 day날 사는 다음 땅의 가격 */
export function landQuote(bought: number, rate: number, day: number): LandQuote {
  const n = Math.min(bought, MAX_PLOTS - 1);
  const base = LAND_BASE_PRICE[n], dev = devIndex(rate), noise = dailyNoise(day, n), boom = boomMultiplier(day);
  return { gold: round3(base * dev * noise * boom), contracts: LAND_CONTRACTS[n], boom: boom > 1.05, parts: { base, dev, noise, boom } };
}

// ---------- 사람 간 거래: 땅의 가치의 10% ~ 200% ----------
export const TRADE_MIN_RATIO = 0.1;
export const TRADE_MAX_RATIO = 2;

/** 땅의 가치 = 그 땅을 지금 살 때의 시장가(구매 순서 기준) + 올려 둔 집·가게에 투자한 가치 */
export const plotValue = (marketPrice: number, invested: number) => Math.round(marketPrice + invested);

export const tradeBounds = (value: number) => ({ min: Math.ceil(value * TRADE_MIN_RATIO), max: Math.floor(value * TRADE_MAX_RATIO) });
export const isValidTradePrice = (price: number, value: number) => {
  const { min, max } = tradeBounds(value);
  return Number.isFinite(price) && Number.isInteger(price) && price >= min && price <= max;
};

// ---------- 표시용 ----------
/** 천 단위 쉼표 (브라우저 언어 설정과 상관없이 항상 같은 모양) */
export const commas = (n: number) => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** 큰 숫자를 한글 단위로 줄여서 보여 준다 (좁은 칸용): 12,345 → 12,345 / 1.2억 / 3,450만 */
export function compact(n: number): string {
  const v = Math.floor(n);
  if (v >= 1e12) return `${(v / 1e12).toFixed(1).replace(/\.0$/, '')}조`;
  if (v >= 1e8) return `${(v / 1e8).toFixed(1).replace(/\.0$/, '')}억`;
  if (v >= 1e5) return `${commas(Math.floor(v / 1e4))}만`;
  return commas(v);
}
