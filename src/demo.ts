// 미리보기용: 주소에 ?demo=1 을 붙이면 키운 마을·친구 집이 있는 상태로 열린다 (저장하지 않음).
import { state, refreshRate, profile } from './state';
import { friends } from './net/friends';
import { todos } from './todos';

export const isDemo = () => new URLSearchParams(location.search).has('demo');

export function applyDemo() {
  profile.name = '유준';
  Object.assign(state, { houseLevel: 45, storeLevels: [40, 33, 28, 22, 15, 9], plotsBought: 6, gold: 48_250_000, tokens: 12, contracts: 5, bombs: 2, accrued: 3_400_000 });
  refreshRate();
  const now = Date.now();
  todos.main = [
    { id: 'm1', title: '운동 30분', plannedAt: now - 3 * 3600_000, doneAt: now - 600_000 },
    { id: 'm2', title: '영어 단어 30개', plannedAt: now - 3600_000, doneAt: null },
    { id: 'm3', title: '알바 지원서 쓰기', plannedAt: now - 120_000, doneAt: null },
  ];
  todos.normal = [
    { id: 'n1', title: '책 30쪽 읽기', doneAt: now - 900_000, lucky: true, won: true },
    { id: 'n2', title: '방 정리', doneAt: null, lucky: false, won: false },
  ];
  friends.push(
    { uid: 'f1', name: '하늘', houseLevel: 62, stores: 8, online: true },
    { uid: 'f2', name: '민재', houseLevel: 18, stores: 3, online: true },
    { uid: 'f3', name: '서윤', houseLevel: 33, stores: 5, online: false },
  );
}
