# Vacation Todo

TypeScript + Vite + Phaser 3 기반 웹 게임 프로젝트.

## 시작하기
```bash
npm install
npm run dev      # 개발 서버
npm run build    # 타입체크 + 프로덕션 빌드
```

> 어디를 고치면 되는지는 **EDITING.md** 에 정리해 두었습니다.

## 구조
- `src/main.ts` — Phaser 게임 설정
- `src/scenes/` — 씬 (Boot, Game)
- `public/assets/` — 이미지/사운드 등 에셋
- `src/net/realtime.ts` — Firebase 실시간 연동 (익명 로그인, 방·플레이어 상태 동기화)
- `src/net/firebaseConfig.ts` — Firebase 프로젝트 vacation0191 설정값
- `firestore.rules` — Firestore 보안 규칙 (고친 뒤 Firebase 콘솔에서 게시해야 적용)

## 실시간 연동
Firebase SDK는 npm 대신 CDN에서 불러옵니다. 주소 뒤에 `?room=방이름`을 붙이면 다른 방으로 들어갑니다.
```ts
const room = await joinRoom('lobby', '유준', { x: 100, y: 100 });
room.onPlayers((players) => { /* 접속 중인 플레이어 목록 */ });
room.setState({ x: 120 });   // 내 상태 (0.25초 단위로 묶어서 전송)
room.setRoom({ round: 2 });  // 방 공용 상태
```

`main` 푸시 시 GitHub Pages로 자동 배포됩니다 (Settings → Pages → Source: GitHub Actions).
