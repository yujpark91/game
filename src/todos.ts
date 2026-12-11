// 할 일 규칙과 저장. 화면(DOM)과 분리해 두어 규칙만 따로 고칠 수 있게 한다.
import { state, emit, refreshRate } from './state';
import { TOKENS_PER_MAIN, MAIN_PER_DAY, MAIN_WAIT_MIN } from './economy';

export const MAIN_TOTAL = MAIN_PER_DAY;
export const NORMAL_DAILY_LIMIT = 10;
export const CONTRACT_CHANCE = 0.5;
const WAIT_MS = MAIN_WAIT_MIN * 60 * 1000;
const KEY = 'vacationtodo:v3'; // v3: 경제 개편 + 시작 지급 축소 (이전 저장분은 쓰지 않는다)

export interface MainTodo { id: string; title: string; plannedAt: number; doneAt: number | null }
// lucky: 계약서 당첨 여부는 만들 때 한 번만 정한다 (완료·되돌리기를 반복해도 다시 뽑을 수 없게)
export interface NormalTodo { id: string; title: string; doneAt: number | null; lucky: boolean; won: boolean }

export const todos = { day: '', main: [] as MainTodo[], normal: [] as NormalTodo[], planBonus: false };

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const uid = () => Math.random().toString(36).slice(2, 9);

export type MainStatus = 'done' | 'wait' | 'ready';
export const mainStatus = (t: MainTodo, now = Date.now()): MainStatus =>
  t.doneAt ? 'done' : now < t.plannedAt + WAIT_MS ? 'wait' : 'ready';
export const waitMinutes = (t: MainTodo, now = Date.now()) => Math.max(1, Math.ceil((t.plannedAt + WAIT_MS - now) / 60000));

export const mainDoneCount = () => todos.main.filter((t) => t.doneAt).length;
export const normalDoneCount = () => todos.normal.filter((t) => t.doneAt).length;
export const normalLeft = () => NORMAL_DAILY_LIMIT - todos.normal.length;
export const mainLeft = () => MAIN_TOTAL - todos.main.length;

/** 아직 안 끝낸 할 일 (주요 → 일반 순). 알림 배지와 알림 배너가 이 목록을 쓴다 */
export interface Pending { kind: 'main' | 'normal'; id: string; title: string }
export function pendingList(): Pending[] {
  return [
    ...todos.main.filter((t) => !t.doneAt).map((t) => ({ kind: 'main' as const, id: t.id, title: t.title })),
    ...todos.normal.filter((t) => !t.doneAt).map((t) => ({ kind: 'normal' as const, id: t.id, title: t.title })),
  ];
}
export const pendingCount = () => pendingList().length;

// ---- 저장 / 불러오기 ----
export function save() {
  if (new URLSearchParams(location.search).has('demo')) return; // 미리보기는 저장하지 않는다
  const { tokens, gold, contracts, bombs, accrued, houseLevel, storeLevels, plotsBought } = state;
  localStorage.setItem(KEY, JSON.stringify({ todos, wallet: { tokens, gold, contracts, bombs, accrued, houseLevel, storeLevels, plotsBought }, savedAt: Date.now() }));
}

function newDay() { todos.day = dayKey(); todos.main = []; todos.normal = []; todos.planBonus = false; }

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      Object.assign(state, s.wallet);
      refreshRate(); // 닫혀 있던 동안의 수익은 현재 가게 구성의 수입으로 계산
      const away = Math.max(0, (Date.now() - (s.savedAt ?? Date.now())) / 1000);
      state.accrued = Math.min(state.accrued + away * state.rate, state.rate * state.capSeconds);
      Object.assign(todos, s.todos);
    }
  } catch { /* 저장값이 깨졌으면 새로 시작 */ }
  if (todos.day !== dayKey()) newDay();
}

/** 날짜가 바뀌었으면 새 하루로 넘어간다 (자정에 앱이 켜져 있어도 동작) */
export function rollDayIfNeeded() { if (todos.day !== dayKey()) { newDay(); commit(); } }

// ---- 되돌리기: 동작 직전 상태를 통째로 저장해 둔다. 토큰·계약서를 쓰는 동작이 일어나면 지운다 ----
interface Snapshot { main: string; normal: string; tokens: number; contracts: number; bombs: number }
let snapshot: Snapshot | null = null;
const snap = () => { snapshot = { main: JSON.stringify(todos.main), normal: JSON.stringify(todos.normal), tokens: state.tokens, contracts: state.contracts, bombs: state.bombs }; };
export const canUndo = () => snapshot !== null;
export function undo() {
  if (!snapshot) return;
  todos.main = JSON.parse(snapshot.main);
  todos.normal = JSON.parse(snapshot.normal);
  state.tokens = snapshot.tokens; state.contracts = snapshot.contracts; state.bombs = snapshot.bombs;
  snapshot = null;
  commit();
}
export const clearUndo = () => { snapshot = null; };

export function commit() { save(); emit(); }

// ---- 동작 ----
/** 주요 할 일 계획 (하루 3개). 3개를 다 계획하면 토지 계약서 1장 */
export function planMain(title: string): string | null {
  const name = title.trim();
  if (!name || mainLeft() <= 0) return null;
  todos.main.push({ id: uid(), title: name, plannedAt: Date.now(), doneAt: null });
  clearUndo();
  let msg = `'${name}' 계획했어요 · ${MAIN_WAIT_MIN}분 뒤부터 완료할 수 있어요`;
  if (todos.main.length === MAIN_TOTAL && !todos.planBonus) { todos.planBonus = true; state.contracts += 1; msg = '3개 계획 완료 · 토지 계약서 +1'; }
  commit();
  return msg;
}

/** 주요 할 일 완료. 알림 문구를 돌려준다 (완료할 수 없으면 null) */
export function completeMain(id: string): string | null {
  const t = todos.main.find((x) => x.id === id);
  if (!t || mainStatus(t) !== 'ready') return null;
  snap();
  t.doneAt = Date.now();
  state.tokens += TOKENS_PER_MAIN;
  let msg = `${t.title} 완료 · 주요 토큰 +${TOKENS_PER_MAIN}`;
  if (mainDoneCount() === MAIN_TOTAL) { state.bombs += 1; msg += ' · 폭파 +1'; }
  commit();
  return msg;
}

export function completeNormal(id: string): string | null {
  const t = todos.normal.find((x) => x.id === id);
  if (!t || t.doneAt) return null;
  snap();
  t.doneAt = Date.now();
  t.won = t.lucky;
  if (t.won) state.contracts += 1;
  commit();
  return t.won ? `${t.title} 완료 · 토지 계약서 당첨!` : `${t.title} 완료`;
}

export function addNormal(title: string): boolean {
  const name = title.trim();
  if (!name || normalLeft() <= 0) return false;
  todos.normal.push({ id: uid(), title: name, doneAt: null, lucky: Math.random() < CONTRACT_CHANCE, won: false });
  clearUndo();
  commit();
  return true;
}
