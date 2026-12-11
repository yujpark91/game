// ★ 디자인 수정은 이 파일에서 시작하세요. 색·글꼴·둥글기가 여기 한 곳에 있고,
//   화면(CSS)과 지도(Phaser)가 모두 이 값을 읽습니다.
export const theme = {
  color: {
    ink: '#4b3f36',        // 기본 글자 (진한 갈색, 검정보다 부드럽게)
    inkSoft: '#6f6154',    // 보조 글자
    paper: '#fffcf5',      // 패널·시트 바탕
    paperEdge: '#e6d9bf',  // 패널 테두리
    page: '#dfe9d2',       // 앱 바깥 배경(PC에서 양옆)
    grass: '#b9e1a0',      // 지도 풀밭
    grassDeep: '#a3d487',
    path: '#f3e5c6',       // 지도 길
    water: '#bfe3ee',
    gold: '#f6c64f',       // 골드(동전)
    goldEdge: '#cf942a',
    token: '#4fc2b0',      // 주요 토큰(보석)
    tokenEdge: '#2c9686',
    contract: '#f3dcae',   // 토지 계약서
    contractEdge: '#b98a4a',
    bomb: '#5b5560',
    primary: '#98d684',    // 버튼(부드러운 연두) — 글자는 ink 색을 씀
    primaryEdge: '#6fb35c',
    sub: '#ffe3a1',        // 보조 버튼·내 말풍선
    subEdge: '#e8c66d',
    danger: '#f4a58a',     // 알림 배지
    dangerEdge: '#d9805f',
    roofs: ['#ee8f7a', '#7fb4e6', '#f0c15a', '#9fd08a', '#74c4b4', '#f2a6c4'], // 집 지붕 색 (사람마다 돌아가며)
  },
  font: {
    display: "'Jua', 'Gowun Dodum', sans-serif",       // 제목·숫자
    body: "'Gowun Dodum', 'Noto Sans KR', sans-serif", // 본문
  },
  radius: { sm: 12, md: 18, lg: 26 },
};

export type Theme = typeof theme;

/** 위 값을 CSS 변수(--c-ink 등)로 내보낸다. 앱 시작할 때 한 번 호출. */
export function applyTheme() {
  const r = document.documentElement.style;
  for (const [k, v] of Object.entries(theme.color)) {
    if (typeof v === 'string') r.setProperty(`--c-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}`, v);
  }
  r.setProperty('--f-display', theme.font.display);
  r.setProperty('--f-body', theme.font.body);
  for (const [k, v] of Object.entries(theme.radius)) r.setProperty(`--r-${k}`, `${v}px`);
}

export const hex = (c: string) => parseInt(c.replace('#', ''), 16);
