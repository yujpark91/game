// 지도는 가로 390 논리 좌표로 고정하고, 세로는 화면 비율에 맞춰 늘린다 (글자 크기가 화면마다 흔들리지 않게)
export const MAP_W = 390;
export const DPR = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
export const FONT_UI = "'Noto Sans KR', sans-serif";
export const FONT_DISPLAY = "'Jua', sans-serif";
// 하단 할 일 바(56 + 여백 12)가 가리는 만큼 지도 내용을 위로 올려 보여 준다
export const BAR_COVER = 74;
// 지도 내용(집, 땅)의 세로 중심
export const CONTENT_CY = 215;

// 집·땅 라벨까지 다 보이려면 필요한 세로 논리 높이 (내용 62~368 + 할 일 바가 가리는 74 + 여유)
const NEED_H = 388;

export function mapSize() {
  const el = document.getElementById('game')!;
  const cw = Math.max(1, el.clientWidth), ch = Math.max(1, el.clientHeight);
  // 기본은 가로 390. 세로가 모자라는 짧은 화면에서만 지도를 살짝 줄여(가로를 넓혀) 내용이 잘리지 않게 한다
  const w = Math.max(MAP_W, Math.ceil(NEED_H * (cw / ch)));
  return { w, h: Math.round(w * (ch / cw)) };
}
