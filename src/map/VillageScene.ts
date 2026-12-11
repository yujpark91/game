// 마을 지도(Phaser). 내 집이 가운데, 가게·친구 집·판매 땅이 그 둘레에 놓인다.
// 드래그로 움직이고, 휠·두 손가락으로 확대/축소, 건물을 누르면 bus 로 알린다.
import Phaser from 'phaser';
import { state, profile, onChange } from '../state';
import { storeName, TXT } from '../strings';
import { theme, hex } from '../theme';
import { friends } from '../net/friends';
import { roofFor } from '../ui/art';
import { bus } from '../ui/bus';
import { compact, MAX_PLOTS } from '../economy';
import { currentLandQuote } from '../actions';
import { STORE_SLOTS, FRIEND_SLOTS, EXTRA_SALE, WORLD, ZOOM } from './layout';
import * as A from './art';

const C = theme.color;
const DPR = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
const BASE = 56; // 건물 가운데에서 바닥선까지 거리

interface Hit { x: number; y: number; w: number; h: number; evt: string; data?: unknown }

export class VillageScene extends Phaser.Scene {
  private dyn: Phaser.GameObjects.GameObject[] = [];
  private hits: Hit[] = [];
  private sig = '';
  private userZoom = ZOOM.start;
  private pinch = 0;
  private downAt = { x: 0, y: 0, t: 0, moved: false };

  constructor() { super('Village'); }

  create() {
    this.drawGround();
    this.fitCamera(true);
    this.scale.on(Phaser.Scale.Events.RESIZE, () => this.fitCamera(false));
    this.setupInput();
    const off = onChange(() => this.render());
    const off2 = bus.on('friends', () => this.render());
    bus.on('profile', () => this.render(true));
    bus.on('recenter', () => this.recenter());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { off(); off2?.(); });
    this.render(true);
  }

  // ---------- 카메라 ----------
  private fitCamera(first: boolean) {
    const cam = this.cameras.main;
    if (first) this.userZoom = Phaser.Math.Clamp(this.scale.width / DPR / 540, ZOOM.min, ZOOM.start); // 폭이 좁으면 조금 줄여서 양옆 건물이 보이게
    const mid = first ? { x: 0, y: 20 } : { x: cam.midPoint.x, y: cam.midPoint.y };
    cam.setSize(this.scale.width, this.scale.height);
    cam.setZoom(DPR * this.userZoom);
    cam.setBounds(-WORLD.w / 2, -WORLD.h / 2, WORLD.w, WORLD.h);
    cam.centerOn(mid.x, mid.y);
  }
  private recenter() { this.cameras.main.centerOn(0, 20); }

  private setupInput() {
    this.input.addPointer(1);
    const cam = this.cameras.main;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { this.downAt = { x: p.x, y: p.y, t: p.downTime, moved: false }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const p1 = this.input.pointer1, p2 = this.input.pointer2;
      if (p1.isDown && p2.isDown) { // 두 손가락 확대·축소
        const d = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        if (this.pinch) this.setZoom(this.userZoom * (d / this.pinch));
        this.pinch = d; this.downAt.moved = true; return;
      }
      this.pinch = 0;
      if (!p.isDown) return;
      const dx = p.x - p.prevPosition.x, dy = p.y - p.prevPosition.y;
      if (Math.hypot(p.x - this.downAt.x, p.y - this.downAt.y) > 6 * DPR) this.downAt.moved = true;
      if (this.downAt.moved) { cam.scrollX -= dx / cam.zoom; cam.scrollY -= dy / cam.zoom; }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      this.pinch = 0;
      if (this.downAt.moved || p.upTime - this.downAt.t > 450) return;
      const w = cam.getWorldPoint(p.x, p.y);
      const hit = [...this.hits].reverse().find((h) => w.x >= h.x - h.w / 2 && w.x <= h.x + h.w / 2 && w.y >= h.y - h.h / 2 && w.y <= h.y + h.h / 2);
      if (hit) bus.emit(hit.evt, hit.data);
    });
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.setZoom(this.userZoom * (dy > 0 ? 0.92 : 1.08)));
  }
  private setZoom(z: number) {
    this.userZoom = Phaser.Math.Clamp(z, ZOOM.min, ZOOM.max);
    this.cameras.main.setZoom(DPR * this.userZoom);
  }

  // ---------- 바닥(한 번만 그림) ----------
  private drawGround() {
    const g = this.add.graphics().setDepth(0);
    const { w, h } = WORLD;
    g.fillStyle(hex(C.grass)).fillRect(-w / 2, -h / 2, w, h);
    // 풀밭 얼룩 (같은 모양이 반복되지 않게 시드 난수로)
    const rnd = new Phaser.Math.RandomDataGenerator(['village-1']);
    for (let i = 0; i < 70; i++) g.fillStyle(hex(C.grassDeep), 0.35).fillEllipse(rnd.between(-w / 2, w / 2), rnd.between(-h / 2, h / 2), rnd.between(90, 220), rnd.between(40, 90));
    // 연못과 장식
    A.drawPond(g, -470, 360);
    const spots = [...STORE_SLOTS, ...FRIEND_SLOTS, EXTRA_SALE, { x: 0, y: 0 }];
    const free = (x: number, y: number) => spots.every((s) => Math.hypot(s.x - x, s.y - y) > 120) && Math.hypot(x + 470, y - 360) > 130;
    let placed = 0, tries = 0;
    while (placed < 46 && tries++ < 400) {
      const x = rnd.between(-w / 2 + 40, w / 2 - 40), y = rnd.between(-h / 2 + 40, h / 2 - 20);
      if (!free(x, y)) continue;
      const r = rnd.frac();
      if (r < 0.55) A.drawTree(g, x, y, 0.8 + rnd.frac() * 0.5); else if (r < 0.8) A.drawBush(g, x, y); else A.drawFlowerPatch(g, x, y, placed);
      placed++;
    }
  }

  // ---------- 건물(상태가 바뀔 때 다시 그림) ----------
  private chip(x: number, y: number, label: string, o: { bg?: string; fg?: string; sub?: string } = {}) {
    const t = this.add.text(0, 0, label, { fontFamily: theme.font.display, fontSize: '15px', color: o.fg ?? C.ink }).setResolution(DPR);
    const s = o.sub ? this.add.text(0, 0, o.sub, { fontFamily: theme.font.body, fontSize: '12px', color: C.inkSoft }).setResolution(DPR) : null;
    const w = Math.max(t.width, s?.width ?? 0) + 24, h = s ? 41 : 27;
    const g = this.add.graphics();
    g.fillStyle(0x5e7a3a, 0.18).fillRoundedRect(-w / 2, 2, w, h, 12);
    g.fillStyle(hex(o.bg ?? C.paper)).fillRoundedRect(-w / 2, 0, w, h, 12).lineStyle(2, hex(C.paperEdge)).strokeRoundedRect(-w / 2, 0, w, h, 12);
    t.setOrigin(0.5, 0).setPosition(0, 4);
    s?.setOrigin(0.5, 0).setPosition(0, 23);
    const box = this.add.container(x, y, s ? [g, t, s] : [g, t]).setDepth(5);
    this.dyn.push(box);
  }

  private render(force = false) {
    const q = currentLandQuote();
    const sig = [state.houseLevel, state.storeLevels.join(','), state.plotsBought, q.gold, q.contracts, profile.name,
      friends.map((f) => `${f.uid}${f.houseLevel}${f.online}`).join(',')].join('|');
    if (!force && sig === this.sig) return;
    this.sig = sig;
    this.dyn.forEach((o) => o.destroy()); this.dyn = []; this.hits = [];
    const g = this.add.graphics().setDepth(2); this.dyn.push(g);
    const rg = this.add.graphics().setDepth(1); this.dyn.push(rg);
    const used: { x: number; y: number }[] = [{ x: 0, y: 0 }];

    // 내 집
    A.drawHouse(g, 0, BASE, state.houseLevel, roofFor(profile.name));
    this.chip(0, BASE + 12, `${profile.name}의 집`, { bg: C.sub, sub: `Lv.${state.houseLevel}` });
    this.hits.push({ x: 0, y: 0, w: 150, h: 130, evt: 'tap:house' });

    // 가게와 가게 터
    STORE_SLOTS.forEach((s, i) => {
      if (i < state.storeLevels.length) {
        used.push(s);
        A.drawStore(g, s.x, s.y + BASE, i, state.storeLevels[i]);
        this.chip(s.x, s.y + BASE + 12, storeName(i), { sub: `Lv.${state.storeLevels[i]}` });
        this.hits.push({ x: s.x, y: s.y, w: 120, h: 110, evt: 'tap:store', data: i });
      } else if (i <= state.plotsBought && state.storeLevels.length < STORE_SLOTS.length && i === state.storeLevels.length) {
        used.push(s);
        A.drawLot(g, s.x, s.y + 10, true);
        this.chip(s.x, s.y + BASE + 6, '가게 터');
        this.hits.push({ x: s.x, y: s.y + 10, w: 120, h: 100, evt: 'tap:lot' });
      }
    });

    // 판매 중인 땅: 다음 가게 자리(또는 가게 자리를 다 쓴 뒤에는 한쪽 구석)
    if (state.plotsBought < MAX_PLOTS) {
      const nextSlot = state.plotsBought + 1;
      const s = nextSlot < STORE_SLOTS.length && nextSlot > state.storeLevels.length - 1 ? STORE_SLOTS[nextSlot] : EXTRA_SALE;
      const taken = state.storeLevels.length > nextSlot;
      if (!taken) {
        used.push(s);
        A.drawSaleSign(g, s.x, s.y + 10);
        this.dyn.push(this.add.text(s.x, s.y, '판매중', { fontFamily: theme.font.display, fontSize: '16px', color: '#fff6e3' }).setOrigin(0.5).setResolution(DPR).setDepth(3));
        this.chip(s.x, s.y + BASE + 4, '판매 중인 땅', { bg: q.boom ? C.danger : C.paper, sub: `계약서 ${q.contracts} · ${compact(q.gold)} G` });
        this.hits.push({ x: s.x, y: s.y + 10, w: 120, h: 110, evt: 'tap:sale' });
      }
    }

    // 친구 집
    friends.slice(0, FRIEND_SLOTS.length).forEach((f, i) => {
      const s = FRIEND_SLOTS[i];
      used.push(s);
      A.drawHouse(g, s.x, s.y + BASE, f.houseLevel, roofFor(f.name));
      this.chip(s.x, s.y + BASE + 12, f.name, { sub: `Lv.${f.houseLevel} · ${f.online ? '접속 중' : '자리 비움'}` });
      this.hits.push({ x: s.x, y: s.y, w: 140, h: 120, evt: 'tap:friend', data: f });
    });
    if (!friends.length) {
      const s = FRIEND_SLOTS[0];
      A.drawLot(g, s.x, s.y + 10, false);
      this.chip(s.x, s.y + BASE + 4, '친구 집 자리', { sub: '친구가 들어오면 집이 생겨요' });
      used.push(s);
    }

    // 길: 가운데 큰길(가로) + 각 자리로 내려가는 세로길
    const STREET = BASE + 32;
    const xs = used.map((u) => u.x), x1 = Math.min(...xs, -60), x2 = Math.max(...xs, 60);
    A.drawRoad(rg, x1, STREET, x2, STREET, 34);
    const seen = new Set<number>();
    used.forEach((u) => {
      if (u.x === 0 && u.y === 0) return;
      const by = u.y + BASE + 6;
      if (u.x === 0) { const lo = Math.min(...used.filter((k) => k.x === 0).map((k) => k.y)) + BASE, hi = Math.max(...used.filter((k) => k.x === 0).map((k) => k.y)) + BASE; if (!seen.has(0)) { seen.add(0); A.drawRoad(rg, 0, Math.min(lo, STREET), 0, Math.max(hi, STREET), 30); } return; }
      A.drawRoad(rg, u.x, STREET, u.x, by, 26);
    });
  }
}
