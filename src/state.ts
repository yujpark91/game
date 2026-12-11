// 게임 상태. 경제 수치는 economy.ts / economy.tables.ts 에서 온다.
import { START, CAP_SECONDS, villageRate } from './economy';

type Fn = () => void;

export const state = {
  tokens: START.tokens as number,
  gold: START.gold as number,
  contracts: START.contracts as number,
  bombs: START.bombs as number,
  // 마을
  houseLevel: START.houseLevel as number,
  storeLevels: [...START.storeLevels] as number[], // 가게마다 레벨 (0번째가 처음부터 있는 가게)
  plotsBought: START.plotsBought as number,        // 지금까지 산 땅 수 (땅값·계약서 수가 여기서 정해짐)
  // 가게 수익: 초당 rate 만큼 쌓이고, capSeconds(24시간) 분량에서 멈춘다
  accrued: 0,
  rate: villageRate(START.houseLevel, START.storeLevels),
  capSeconds: CAP_SECONDS,
  // 접속 상태
  presence: 'wait' as 'wait' | 'on' | 'off',
  players: 0,
};

// ---- 프로필(이름·서버): 게임 진행과 따로 저장해서, 진행을 초기화해도 남는다 ----
const PROFILE_KEY = 'vacationtodo:profile';
export const profile = { name: '새 주민', server: 'lobby' };

export function loadProfile() {
  try { Object.assign(profile, JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}')); } catch { /* 새로 시작 */ }
  const q = new URLSearchParams(location.search).get('room'); // 주소의 ?room= 이 있으면 그걸 우선
  if (q) profile.server = q;
}
export function saveProfile() { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); emit(); }

/** 집·가게 레벨이 바뀌면 초당 수입을 다시 계산한다 */
export function refreshRate() {
  state.rate = villageRate(state.houseLevel, state.storeLevels);
}

// ---- 알림 ----
const listeners = new Set<Fn>();   // 값이 바뀔 때
const tickers = new Set<Fn>();     // 매초 (수익 표시용 — 시트를 다시 그리지 않도록 따로 둔다)
export const onChange = (fn: Fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const onTick = (fn: Fn) => { tickers.add(fn); return () => tickers.delete(fn); };
export const emit = () => listeners.forEach((fn) => fn());

type CollectListener = (amount: number) => void;
const collectListeners = new Set<CollectListener>();
export const onCollect = (fn: CollectListener) => { collectListeners.add(fn); return () => collectListeners.delete(fn); };

export const accrualCap = () => state.rate * state.capSeconds;

export function tickIncome() {
  state.accrued = Math.min(state.accrued + state.rate, accrualCap());
  tickers.forEach((fn) => fn());
}

export function collect(): number {
  const amount = Math.floor(state.accrued);
  if (amount <= 0) return 0;
  state.gold += amount;
  state.accrued = 0;
  emit();
  collectListeners.forEach((fn) => fn(amount));
  return amount;
}
