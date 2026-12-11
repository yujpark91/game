// 화면에 나오는 이름·문구 중 자주 바꿀 만한 것들. 여기만 고치면 화면 전체에 반영됩니다.
export const STORE_NAMES = ['라멘집', '분식집', '꽃집', '빵집', '카페', '문구점', '서점', '과일가게', '아이스크림', '세탁소', '장난감 가게', '공방'];
export const storeName = (i: number) => STORE_NAMES[i % STORE_NAMES.length];

export const TABS = { home: '내 집', village: '마을', chat: '서버 채팅' } as const;

export const TXT = {
  currency: '재화', items: '아이템',
  token: '토큰', gold: '골드', contract: '토지 계약서', bomb: '폭파',
  contractHelp: '땅을 살 때 써요',
  unit: '개',
  todoTitle: '오늘의 할 일', mainTodo: '주요 할 일', normalTodo: '일반 할 일',
  alertTitle: '할 일 알림', alertBody: '아직 안 했어요',
  noFriends: '아직 이 서버에는 나뿐이에요. 친구가 들어오면 집이 생겨요.',
  defaultName: '새 주민',
};
