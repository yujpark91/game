# 어디를 고치면 되나요? (수정 안내)

"이 부분만 바꾸고 싶다" 싶을 때 아래 표에서 찾으세요. 한 파일이 한 가지 일만 하도록 나눠 두었습니다.

## 디자인

| 바꾸고 싶은 것 | 여는 파일 |
|---|---|
| **색, 글꼴, 둥글기 전부** | `src/theme.ts` (여기 값이 화면과 지도 둘 다에 적용됨) |
| 앱 틀, 하단 탭, 버튼, 시트(아래에서 올라오는 창), 알림 모양 | `src/theme/base.css` |
| 각 화면 안쪽 모양 (마을 위 정보, 내 집, 채팅, 할 일·보유 아이템 창) | `src/theme/screens.css` (칸 이름이 아래 화면 파일의 함수와 같음) |
| 아이콘 (골드, 토큰, 계약서, 폭파, 탭 아이콘) | `src/ui/icons.ts` — 같은 방식(색 면 + 진한 테두리)으로 그려 주세요 |
| 집·가게 그림 — 지도 위 | `src/map/art.ts` (`drawHouse`, `drawStore`, `drawTree` … 건물 하나당 함수 하나) |
| 집·가게 그림 — 화면 속 (내 집 탭 등) | `src/ui/art.ts` |
| 건물이 놓이는 자리, 지도 크기, 확대 범위 | `src/map/layout.ts` |

## 화면

| 바꾸고 싶은 것 | 여는 파일 |
|---|---|
| **마을 위에 떠 있는 정보**(이름, 설정, 골드·토큰, 할 일 이모지, 알림 배너) | `src/ui/screens/village.ts` |
| 마을 지도 자체(길, 건물 배치, 터치) | `src/map/VillageScene.ts` |
| **내 집 탭** (집 올리기 / 수익 받기 / 가게 / 미니게임 / 땅) | `src/ui/screens/home.ts` — `secHouse`, `secIncome`, `secStores`, `secMinigame`, `secLand` 함수가 한 칸씩 |
| 서버 채팅 탭 | `src/ui/screens/chat.ts` |
| 하단 탭 구성(이름·순서), 주소로 화면 열기 | `src/ui/shell.ts`, 탭 이름은 `src/strings.ts` |
| **보유 아이템 창** (골드·토큰을 누르면) | `src/ui/sheets/inventory.ts` — 항목을 늘리려면 `row(...)` 한 줄 추가 |
| 할 일 창 | `src/ui/sheets/todo.ts` |
| 프로필·설정 창 (이름, 서버) | `src/ui/sheets/settings.ts` |
| 땅 사기 / 가게 짓기 / 가게 올리기 / 친구 집 창 | `src/ui/sheets/town.ts` |
| 미니게임 '동전 줍기' | `src/ui/sheets/minigame.ts` |
| 화면에 나오는 글자(가게 이름, 아이템 이름, 안내 문구) | `src/strings.ts` |

## 규칙·숫자

| 바꾸고 싶은 것 | 여는 파일 |
|---|---|
| 레벨별 비용·수입 표 (집, 가게, 땅) | `tools/economy-gen.mjs` 의 값을 고친 뒤 `node tools/economy-gen.mjs --emit` → `src/economy.tables.ts` 가 다시 만들어짐 (그 파일은 직접 고치지 않기) |
| 시작 지급, 토큰 하루 한도, 땅값 변동 폭, 호재 확률, 거래 범위(10~200%) | `src/economy.ts` 맨 위 상수들 |
| 할 일 규칙 (대기 시간, 계약서 확률, 하루 개수) | `src/todos.ts`, `src/economy.ts`(`MAIN_WAIT_MIN` 등) |
| 집 업그레이드·가게 짓기·땅 사기·미니게임 보상 | `src/actions.ts` |
| 채팅 보안 규칙 | `firestore.rules` (고친 뒤 Firebase 콘솔에서 **게시**해야 적용됨) |

## 확인하는 법

- `npm run dev` 로 실행, 주소 뒤에 붙이면 바로 열리는 것들
  - `?view=home` / `?view=village` / `?view=chat` — 화면
  - `&sheet=inventory` / `todo` / `settings` / `land` / `build` / `minigame` — 창
  - `&demo=1` — 키운 마을·친구 집이 있는 상태로 보기 (저장되지 않음, 디자인 확인용)
- `npx tsx tools/check.mts` — 경제·할 일 규칙 점검 (숫자를 바꾼 뒤에 돌려 보세요)
- `node tools/economy-gen.mjs` — 90일 시뮬레이션 결과 보기
