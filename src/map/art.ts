// 지도에 그리는 건물·나무·길. 건물 하나당 함수 하나라서 모양을 바꾸려면 해당 함수만 고치면 됩니다.
// 색은 theme.ts 에서 오고, 같은 모양의 DOM 버전은 src/ui/art.ts 에 있습니다.
import Phaser from 'phaser';
import { theme, hex } from '../theme';
import { tierOf } from '../ui/art';

type G = Phaser.GameObjects.Graphics;
const C = theme.color;

export function shade(c: number, f: number) {
  const r = Math.min(255, Math.round(((c >> 16) & 255) * f)), g = Math.min(255, Math.round(((c >> 8) & 255) * f)), b = Math.min(255, Math.round((c & 255) * f));
  return (r << 16) | (g << 8) | b;
}
const WALL = 0xfff6e3, WALL_EDGE = 0xe3d2ad, WOOD = 0xc9915f, WOOD_EDGE = 0x9d6b3f, GLASS = 0xcfe9f5;

const soil = (g: G, x: number, y: number, rx: number) => g.fillStyle(0x5e7a3a, 0.2).fillEllipse(x, y, rx * 2, rx * 0.5);

function window_(g: G, x: number, y: number, s: number) {
  g.fillStyle(GLASS).fillRoundedRect(x, y, s, s, 5).lineStyle(3, WALL_EDGE).strokeRoundedRect(x, y, s, s, 5);
  g.lineStyle(2.4, WALL_EDGE).beginPath().moveTo(x + s / 2, y).lineTo(x + s / 2, y + s).moveTo(x, y + s / 2).lineTo(x + s, y + s / 2).strokePath();
}

function flowers(g: G, x: number, y: number, n: number, seed = 1) {
  const cols = [0xf4a3b8, 0xffe08a, 0xffffff, 0xf4a3b8];
  for (let i = 0; i < n; i++) g.fillStyle(cols[(i + seed) % cols.length]).fillCircle(x + i * 9 - (n * 9) / 2, y + (i % 2) * 3, 3.4);
}

/** 집 (내 집·친구 집 공통). cx = 가운데, by = 바닥선 */
export function drawHouse(g: G, cx: number, by: number, level: number, roofColor: string) {
  const t = tierOf(level), roof = hex(roofColor), dark = shade(roof, 0.8);
  const w = 104 + t * 10, h = 72 + t * 6, x0 = cx - w / 2, y0 = by - h;
  soil(g, cx, by + 3, w * 0.66);
  if (t >= 3) { // 옆 별채
    g.fillStyle(WALL).fillRoundedRect(x0 - 40, by - 54, 44, 54, 8).lineStyle(3, WALL_EDGE).strokeRoundedRect(x0 - 40, by - 54, 44, 54, 8);
    g.fillStyle(roof).fillTriangle(x0 - 48, by - 48, x0 - 18, by - 78, x0 + 12, by - 48).lineStyle(3, dark).strokeTriangle(x0 - 48, by - 48, x0 - 18, by - 78, x0 + 12, by - 48);
    window_(g, x0 - 28, by - 38, 16);
  }
  if (t >= 1) { // 굴뚝
    g.fillStyle(0xd9a285).fillRoundedRect(cx + w / 2 - 34, y0 - 36, 15, 34, 3).lineStyle(2.5, 0xb97d63).strokeRoundedRect(cx + w / 2 - 34, y0 - 36, 15, 34, 3);
  }
  g.fillStyle(WALL).fillRoundedRect(x0, y0, w, h, 10);
  g.fillStyle(0xf3e3c0, 0.9).fillRoundedRect(x0 + 2, by - 14, w - 4, 12, { tl: 0, tr: 0, bl: 8, br: 8 });
  g.lineStyle(3, WALL_EDGE).strokeRoundedRect(x0, y0, w, h, 10);
  // 지붕
  const rp = [x0 - 14, y0 + 14, cx, y0 - 56 + t * 2, x0 + w + 14, y0 + 14] as const;
  g.fillStyle(roof).fillTriangle(...rp).lineStyle(3.5, dark).strokeTriangle(...rp);
  g.lineStyle(3, 0xffffff, 0.35).beginPath().moveTo(x0 + 8, y0 + 8).lineTo(cx - 3, y0 - 44 + t * 2).strokePath();
  g.fillStyle(dark, 0.35).fillTriangle(cx, y0 - 56 + t * 2, x0 + w + 14, y0 + 14, cx + 6, y0 + 14);
  // 문·창
  g.fillStyle(WOOD).fillRoundedRect(cx - 9, by - 34, 19, 34, 7).lineStyle(2.5, WOOD_EDGE).strokeRoundedRect(cx - 9, by - 34, 19, 34, 7);
  g.fillStyle(0xfff3c6).fillCircle(cx + 5, by - 16, 2);
  window_(g, x0 + 12, y0 + 30, 24); window_(g, x0 + w - 36, y0 + 30, 24);
  if (t >= 2) g.fillStyle(GLASS).fillCircle(cx, y0 + 10, 8).lineStyle(2.6, WALL_EDGE).strokeCircle(cx, y0 + 10, 8);
  if (t >= 4) { // 깃발
    const top = y0 - 56 + t * 2;
    g.lineStyle(2.5, WOOD_EDGE).beginPath().moveTo(cx, top).lineTo(cx, top - 24).strokePath();
    g.fillStyle(hex(C.danger)).fillTriangle(cx, top - 24, cx + 20, top - 18, cx, top - 12).lineStyle(2, hex(C.dangerEdge)).strokeTriangle(cx, top - 24, cx + 20, top - 18, cx, top - 12);
  }
  flowers(g, x0 + 20, by - 2, 3); flowers(g, x0 + w - 20, by - 2, 3, 2);
}

const AWN = [0x7fb4e6, 0xee8f7a, 0xf0c15a, 0x9fd08a, 0x74c4b4, 0xf2a6c4];
/** 가게. idx 로 차양 색이 정해진다 */
export function drawStore(g: G, cx: number, by: number, idx: number, level: number) {
  const t = tierOf(level), a = AWN[idx % AWN.length], ad = shade(a, 0.8);
  const w = 92 + t * 8, h = 62 + t * 4, x0 = cx - w / 2, y0 = by - h;
  soil(g, cx, by + 3, w * 0.64);
  g.fillStyle(WALL).fillRoundedRect(x0, y0, w, h, 9).lineStyle(3, WALL_EDGE).strokeRoundedRect(x0, y0, w, h, 9);
  g.fillStyle(0xf3e3c0, 0.9).fillRoundedRect(x0 + 2, by - 12, w - 4, 10, { tl: 0, tr: 0, bl: 7, br: 7 });
  // 차양: 줄무늬 + 물결 가장자리
  const ay = y0 - 4;
  g.fillStyle(a).fillRoundedRect(x0 - 8, ay - 20, w + 16, 22, { tl: 8, tr: 8, bl: 0, br: 0 });
  const n = 5, sw = (w + 16) / n;
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) g.fillStyle(0xffffff, 0.78).fillRect(x0 - 8 + i * sw, ay - 20, sw, 22);
    g.fillStyle(i % 2 === 0 ? 0xffffff : a, i % 2 === 0 ? 0.78 : 1).fillCircle(x0 - 8 + i * sw + sw / 2, ay + 2, sw / 2);
  }
  g.lineStyle(3, ad).strokeRoundedRect(x0 - 8, ay - 20, w + 16, 22, { tl: 8, tr: 8, bl: 0, br: 0 });
  window_(g, x0 + 10, y0 + 18, 26);
  g.fillStyle(WOOD).fillRoundedRect(cx + 12, by - 36, 20, 36, 7).lineStyle(2.5, WOOD_EDGE).strokeRoundedRect(cx + 12, by - 36, 20, 36, 7);
  if (t >= 1) for (const s of [-1, 1]) g.fillStyle(hex(C.gold)).fillCircle(cx + s * (w / 2 + 2), y0 + 26, 5).lineStyle(2, hex(C.goldEdge)).strokeCircle(cx + s * (w / 2 + 2), y0 + 26, 5);
  if (t >= 3) g.fillStyle(0xffffff, 0.9).fillRoundedRect(cx - 16, ay - 38, 32, 14, 6).lineStyle(2, ad).strokeRoundedRect(cx - 16, ay - 38, 32, 14, 6);
}

/** 빈 땅. owned=내 땅(가게를 지을 수 있음), 아니면 그냥 풀밭 */
export function drawLot(g: G, cx: number, cy: number, owned: boolean) {
  const w = 120, h = 92;
  g.fillStyle(hex(C.grassDeep), 0.9).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
  if (owned) {
    g.lineStyle(3, 0xffffff, 0.8).strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
    g.fillStyle(0xfffcf5).fillCircle(cx, cy, 20).lineStyle(3, hex(C.primaryEdge)).strokeCircle(cx, cy, 20);
    g.lineStyle(4, hex(C.ink)).beginPath().moveTo(cx - 9, cy).lineTo(cx + 9, cy).moveTo(cx, cy - 9).lineTo(cx, cy + 9).strokePath();
  }
}

/** '판매 중' 푯말 */
export function drawSaleSign(g: G, cx: number, cy: number) {
  const w = 120, h = 92;
  g.fillStyle(hex(C.grassDeep), 0.7).fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 22);
  g.lineStyle(3, WOOD_EDGE).beginPath().moveTo(cx, cy + 4).lineTo(cx, cy + 34).strokePath();
  g.fillStyle(WOOD).fillRoundedRect(cx - 34, cy - 30, 68, 40, 9).lineStyle(3, WOOD_EDGE).strokeRoundedRect(cx - 34, cy - 30, 68, 40, 9);
  g.fillStyle(0xffffff, 0.45).fillRoundedRect(cx - 28, cy - 26, 56, 7, 3);
}

export function drawTree(g: G, x: number, y: number, s = 1) {
  g.fillStyle(0x5e7a3a, 0.2).fillEllipse(x, y + 2, 34 * s, 10 * s);
  g.fillStyle(0xb98a5e).fillRoundedRect(x - 4 * s, y - 14 * s, 8 * s, 16 * s, 2);
  const base = hex(C.grassDeep);
  g.fillStyle(shade(base, 0.82)).fillCircle(x, y - 28 * s, 19 * s).fillCircle(x - 13 * s, y - 20 * s, 13 * s).fillCircle(x + 13 * s, y - 20 * s, 13 * s);
  g.fillStyle(shade(base, 0.98)).fillCircle(x - 2 * s, y - 31 * s, 15 * s).fillCircle(x - 11 * s, y - 22 * s, 10 * s);
  g.fillStyle(0xffffff, 0.22).fillCircle(x - 7 * s, y - 36 * s, 6 * s);
}

export function drawPond(g: G, x: number, y: number) {
  g.fillStyle(shade(hex(C.water), 0.9)).fillEllipse(x, y + 4, 190, 104);
  g.fillStyle(hex(C.water)).fillEllipse(x, y, 190, 100);
  g.fillStyle(0xffffff, 0.45).fillEllipse(x - 30, y - 18, 56, 14);
  g.fillStyle(hex(C.grassDeep)).fillCircle(x + 36, y + 14, 11).fillCircle(x + 56, y + 4, 8);
  g.fillStyle(0xf4a3b8).fillCircle(x + 36, y + 11, 3.4);
}

export function drawBush(g: G, x: number, y: number) {
  const b = hex(C.grassDeep);
  g.fillStyle(shade(b, 0.82)).fillCircle(x, y, 13).fillCircle(x + 14, y + 2, 10);
  g.fillStyle(shade(b, 1)).fillCircle(x - 2, y - 2, 10);
  g.fillStyle(0xf4a3b8).fillCircle(x - 5, y - 4, 2.4).fillCircle(x + 6, y, 2.4);
}

export function drawFlowerPatch(g: G, x: number, y: number, seed: number) { flowers(g, x, y, 4, seed); }

/** 두 점을 잇는 길 (바깥 테두리 + 안쪽) */
export function drawRoad(g: G, x1: number, y1: number, x2: number, y2: number, w = 26) {
  const edge = shade(hex(C.path), 0.9);
  g.lineStyle(w + 5, edge).beginPath().moveTo(x1, y1).lineTo(x2, y2).strokePath();
  g.lineStyle(w, hex(C.path)).beginPath().moveTo(x1, y1).lineTo(x2, y2).strokePath();
  g.fillStyle(edge).fillCircle(x1, y1, (w + 5) / 2).fillCircle(x2, y2, (w + 5) / 2);
  g.fillStyle(hex(C.path)).fillCircle(x1, y1, w / 2).fillCircle(x2, y2, w / 2);
}
