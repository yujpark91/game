// 마을 성장 행동(집 업그레이드, 가게 짓기·올리기, 땅 사기, 미니게임 보상).
// 화면은 여기 있는 함수만 부르면 된다. 비용·규칙은 economy.ts 에 있다.
import { state, emit, refreshRate } from './state';
import {
  houseUpgradeCost, storeUpgradeCost, storeBuildCost, landQuote, dayNumber, MAX_STORES, MAX_PLOTS, type Cost,
} from './economy';
import { clearUndo, commit } from './todos';

export interface Result { ok: boolean; msg: string }
const no = (msg: string): Result => ({ ok: false, msg });
const yes = (msg: string): Result => ({ ok: true, msg });

function pay(c: Cost): string | null {
  if (state.tokens < c.tokens) return `토큰이 ${c.tokens - state.tokens}개 모자라요`;
  if (state.gold < c.gold) return '골드가 모자라요';
  state.tokens -= c.tokens; state.gold -= c.gold;
  clearUndo(); // 쓴 재화를 되돌리기로 다시 받는 일이 없게
  return null;
}

/** 가게는 땅 위에 짓는다: 처음 가게는 기본 땅, 그다음부터는 산 땅 한 칸에 한 채 */
export const freePlots = () => state.plotsBought - (state.storeLevels.length - 1);
export const canBuildMoreStores = () => state.storeLevels.length < MAX_STORES;

export function upgradeHouse(): Result {
  const c = houseUpgradeCost(state.houseLevel);
  if (!c) return no('이미 최고 레벨이에요');
  const e = pay(c); if (e) return no(e);
  state.houseLevel += 1; refreshRate(); commit();
  return yes(`내 집이 Lv.${state.houseLevel}이 되었어요`);
}

export function buildStore(): Result {
  const c = storeBuildCost(state.storeLevels.length);
  if (!c) return no('가게는 더 지을 수 없어요');
  if (freePlots() <= 0) return no('가게를 지을 빈 땅이 없어요. 땅을 먼저 사 주세요');
  const e = pay(c); if (e) return no(e);
  state.storeLevels.push(1); refreshRate(); commit();
  return yes('새 가게를 지었어요');
}

export function upgradeStore(i: number): Result {
  const lv = state.storeLevels[i];
  if (lv === undefined) return no('없는 가게예요');
  const c = storeUpgradeCost(lv, state.houseLevel);
  if (!c) return no(lv >= state.houseLevel ? '내 집 레벨보다 높게 올릴 수 없어요' : '이미 최고 레벨이에요');
  const e = pay(c); if (e) return no(e);
  state.storeLevels[i] = lv + 1; refreshRate(); commit();
  return yes(`가게가 Lv.${lv + 1}이 되었어요`);
}

export const currentLandQuote = () => landQuote(state.plotsBought, state.rate, dayNumber());

export function buyLand(): Result {
  if (state.plotsBought >= MAX_PLOTS) return no('살 수 있는 땅을 모두 샀어요');
  const q = currentLandQuote();
  if (state.contracts < q.contracts) return no(`토지 계약서가 ${q.contracts - state.contracts}장 모자라요`);
  if (state.gold < q.gold) return no('골드가 모자라요');
  state.contracts -= q.contracts; state.gold -= q.gold; state.plotsBought += 1;
  clearUndo(); commit();
  return yes('땅을 샀어요');
}

/** 미니게임 보상: 골드만 준다 (토큰·계약서는 절대 주지 않는다 — 90일 경제가 깨지지 않게) */
export function minigameCoinValue(): number { return Math.max(1500, Math.round(state.rate * 6)); }
export function addGold(n: number) { state.gold += Math.max(0, Math.floor(n)); commit(); }
export { emit };
