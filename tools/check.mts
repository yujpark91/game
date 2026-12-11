// 경제·할 일 규칙 점검. 실행: npx tsx tools/check.mts
const store: Record<string, string> = { 'vacationtodo:v1': JSON.stringify({ wallet: { gold: 999, tokens: 24 } }), 'vacationtodo:v2': JSON.stringify({ wallet: { gold: 5000000, tokens: 2 }, todos: { day: 'x', main: [], normal: [] } }) }; // 옛 저장분
(globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
(globalThis as any).window = { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 };
(globalThis as any).location = { search: '' };

const E = await import('../src/economy.ts');
const T = await import('../src/economy.tables.ts');
const { state } = await import('../src/state.ts');
const Todos = await import('../src/todos.ts');
const Act = await import('../src/actions.ts');

let fail = 0;
const ok = (c: boolean, m: string) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
const mono = (a: readonly number[]) => a.every((v, i) => i === 0 || v >= a[i - 1]);
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

// ---- 표 ----
ok(T.STORE_INCOME.length === 100 && T.STORE_UPGRADE_GOLD.length === 99, '가게 수입 100칸 / 업그레이드 99단계');
ok(T.HOUSE_UPGRADE_TOKENS.length === 99 && T.HOUSE_UPGRADE_GOLD.length === 99, '집 업그레이드 99단계 (1→100)');
ok(T.LAND_BASE_PRICE.length === 100 && T.LAND_CONTRACTS.length === 100, '땅 100칸');
ok(T.STORE_BUILD_TOKENS.length === 11 && T.STORE_BUILD_GOLD.length === 11, '가게 건설 11채(2~12번째)');
ok([T.STORE_INCOME, T.STORE_UPGRADE_GOLD, T.HOUSE_UPGRADE_TOKENS, T.HOUSE_UPGRADE_GOLD, T.STORE_BUILD_TOKENS, T.STORE_BUILD_GOLD, T.LAND_BASE_PRICE, T.LAND_CONTRACTS].every(mono), '모든 표가 올라가기만 함');
const need = sum(T.HOUSE_UPGRADE_TOKENS) + sum(T.STORE_BUILD_TOKENS);
ok(need <= E.MAX_TOKENS_PER_DAY * 90, `토큰 총 필요량 ${need} ≤ 90일 최대 ${E.MAX_TOKENS_PER_DAY * 90}`);
ok(E.MAX_TOKENS_PER_DAY === 6, '하루 최대 토큰 6');
ok(E.houseUpgradeCost(100) === null && E.houseUpgradeCost(99) !== null, '집 100레벨이 최대');
ok(E.storeUpgradeCost(5, 5) === null && E.storeUpgradeCost(5, 6) !== null, '가게는 집 레벨을 넘을 수 없음');
ok(E.storeUpgradeCost(10, 50)!.tokens === 0, '가게 레벨업은 골드만');
ok(E.storeBuildCost(12) === null && E.storeBuildCost(1)!.tokens === T.STORE_BUILD_TOKENS[0], '가게는 최대 12채');

// ---- 땅값 ----
const rate = E.villageRate(1, [1]);
const day = E.dayNumber(new Date(2026, 11, 10));
const q1 = E.landQuote(0, rate, day), q2 = E.landQuote(0, rate, day);
ok(q1.gold === q2.gold, '같은 날·같은 조건이면 땅값이 같다');
let inBand = true, booms = 0, maxBoom = 1;
for (let d = 0; d < 365; d++) {
  const n = E.dailyNoise(day + d, 7); if (n < 0.9 || n > 1.1) inBand = false;
  const b = E.boomMultiplier(day + d); if (b > 1) booms++; maxBoom = Math.max(maxBoom, b);
}
ok(inBand, '하루 변동은 항상 ±10% 안');
ok(maxBoom <= E.BOOM_MAX && maxBoom >= 1.3, `호재 최대 배수 ${maxBoom.toFixed(2)} (1.3~${E.BOOM_MAX})`);
ok(booms > 10 && booms < 120, `1년 중 호재 영향 ${booms}일`);
ok(E.landQuote(50, rate, day).gold > E.landQuote(0, rate, day).gold, '많이 살수록 비싸다');
ok(E.landQuote(0, rate * 100, day).gold > E.landQuote(0, rate, day).gold * 5, '마을이 커지면 땅값도 오른다');
ok(E.landContracts(0) === 1 && E.landContracts(99) > E.landContracts(0), '계약서 요구량이 늘어난다');

// ---- 사람 간 거래 ----
ok(JSON.stringify(E.tradeBounds(1000)) === JSON.stringify({ min: 100, max: 2000 }), '거래가 범위 = 가치의 10% ~ 200%');
ok(E.isValidTradePrice(100, 1000) && E.isValidTradePrice(2000, 1000), '경계값 허용');
ok(!E.isValidTradePrice(99, 1000) && !E.isValidTradePrice(2001, 1000) && !E.isValidTradePrice(NaN, 1000) && !E.isValidTradePrice(150.5, 1000), '범위 밖·비정상 값 거부');
ok(E.plotValue(1000, 500) === 1500, '땅 가치 = 시장가 + 투자한 가치');
ok(E.storeInvested(10, 2) > E.storeInvested(10, 1), '건설비가 든 가게는 투자 가치가 더 크다');

// ---- 표시 ----
ok(E.compact(12345) === '12,345' && E.compact(34_500_000) === '3,450만' && E.compact(120_000_000) === '1.2억', '큰 숫자 줄여 쓰기');

// ---- 저장 초기화 / 시작 지급 ----
Todos.load();
ok(state.gold === E.START.gold && state.tokens === 0 && state.contracts === E.START.contracts, '옛(v1·v2) 저장분은 무시하고 줄인 시작 지급으로 시작');
ok(E.START.gold <= 300_000 && E.START.tokens === 0, '기본 지급은 적다 (골드 30만 이하, 토큰 0)');
ok(Todos.todos.main.length === 0, '주요 할 일은 가짜 데이터 없이 비어서 시작');

// ---- 계획 → 완료 (하루 토큰 6) ----
ok(Todos.planMain('A') !== null && Todos.planMain('B') !== null, '주요 할 일 계획');
const c0 = state.contracts;
Todos.planMain('C');
ok(state.contracts === c0 + 1, '3개를 다 계획하면 토지 계약서 +1');
ok(Todos.planMain('D') === null && Todos.todos.main.length === 3, '주요 할 일은 하루 3개까지');
ok(Todos.completeMain(Todos.todos.main[0].id) === null, '계획 직후에는 완료할 수 없다 (대기 시간)');
Todos.todos.main.forEach((t) => { t.plannedAt -= 11 * 60_000; });
ok(Todos.pendingCount() === 3, '안 한 할 일 개수(알림 배지)');
Todos.completeMain(Todos.todos.main[0].id);
Todos.undo(); ok(state.tokens === 0 && Todos.pendingCount() === 3, '완료 후 되돌리기 → 토큰·목록 복구');
Todos.completeMain(Todos.todos.main[0].id); Todos.clearUndo();
Todos.completeMain(Todos.todos.main[1].id); Todos.clearUndo();
Todos.completeMain(Todos.todos.main[2].id);
ok(state.tokens === 6 && state.bombs === E.START.bombs + 1, '3개 완료 → 토큰 6(하루 최대) + 폭파 1');

// ---- 되돌리기로 쓴 재화를 다시 받는 반복이 막혀 있다 ----
state.gold = 1_000_000;
const up = Act.upgradeHouse();
ok(up.ok && state.houseLevel === 2 && state.tokens === 5, '집 업그레이드: 토큰 1 + 골드 소비');
Todos.undo();
ok(state.tokens === 5 && state.houseLevel === 2, '쓴 뒤에는 되돌리기가 먹지 않는다 (토큰 재획득 반복 불가)');

Todos.addNormal('N1');
Todos.todos.normal[0].lucky = true;
Todos.completeNormal(Todos.todos.normal[0].id);
const k = state.contracts;
const land = Act.buyLand();
ok(land.ok && state.contracts < k && state.plotsBought === 1, '땅 구매: 계약서·골드 소비');
Todos.undo();
ok(state.contracts === k - E.landQuote(0, state.rate, E.dayNumber()).contracts && state.plotsBought === 1, '땅을 산 뒤 되돌려도 계약서가 돌아오지 않는다');

// ---- 가게 ----
state.storeLevels = [1]; state.plotsBought = 0; state.tokens = 10; state.gold = 5_000_000; state.houseLevel = 5;
ok(!Act.buildStore().ok, '빈 땅이 없으면 가게를 지을 수 없다');
state.plotsBought = 1;
const tk = state.tokens;
ok(Act.buildStore().ok && state.storeLevels.length === 2 && state.tokens === tk - E.storeBuildCost(1)!.tokens, '땅이 있으면 가게 건설(토큰+골드)');
ok(Act.upgradeStore(0).ok && state.storeLevels[0] === 2, '가게 레벨업(골드만)');
state.storeLevels[0] = state.houseLevel;
ok(!Act.upgradeStore(0).ok, '가게는 집 레벨을 넘을 수 없다');

// ---- 미니게임: 골드만 ----
const [g1, t1, c1] = [state.gold, state.tokens, state.contracts];
Act.addGold(12345);
ok(state.gold === g1 + 12345 && state.tokens === t1 && state.contracts === c1, '미니게임 보상은 골드만 (토큰·계약서 불변)');
ok(Act.minigameCoinValue() >= 1500, '미니게임 코인 값 최소 1,500');

console.log(fail ? `${fail}개 실패` : '전부 통과');
process.exit(fail ? 1 : 0);
