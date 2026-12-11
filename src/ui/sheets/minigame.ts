// 미니게임 '동전 줍기': 용돈벌이. 횟수 제한 없음, 골드만 번다 (토큰·계약서는 주지 않는다).
// 코인 1개의 값 = 지금 수입의 6초치(최소 1,500). 마을이 커질수록 보상도 같이 커진다.
import { state } from '../../state';
import { addGold, minigameCoinValue } from '../../actions';
import { fmt } from '../dom';
import { openSheet } from '../sheet';
import { icon } from '../icons';

const ROUND_MS = 20_000;
const HOLES = 12;

export function openMinigame() {
  let timer = 0, spawn = 0, running = false, left = ROUND_MS, combo = 0, got = 0, earned = 0, lit = -1, litTimer = 0;
  let root!: HTMLElement;
  const value = minigameCoinValue();

  const paintGrid = () => {
    root.querySelector('#mgGrid')!.innerHTML = Array.from({ length: HOLES }, (_, i) =>
      `<button class="hole ${i === lit ? 'coin' : ''}" data-h="${i}" aria-label="${i === lit ? '동전 줍기' : '빈 구멍'}" ${running ? '' : 'disabled'}>${i === lit ? icon('coin', 34) : ''}</button>`).join('');
  };
  const paintHud = () => {
    root.querySelector('#mgTime')!.textContent = `${Math.ceil(left / 1000)}초`;
    root.querySelector('#mgGot')!.textContent = `${fmt(earned)} G`;
    root.querySelector('#mgCombo')!.textContent = combo >= 2 ? `콤보 x${Math.min(2, 1 + combo * 0.1).toFixed(1)}` : '';
  };
  const light = () => {
    lit = Math.floor(Math.random() * HOLES);
    paintGrid();
    clearTimeout(litTimer);
    const stay = Math.max(520, 950 - (ROUND_MS - left) / 40);
    litTimer = window.setTimeout(() => { if (lit >= 0) { lit = -1; combo = 0; paintGrid(); paintHud(); } }, stay);
  };
  const stop = () => { running = false; clearInterval(timer); clearInterval(spawn); clearTimeout(litTimer); lit = -1; };
  const end = () => {
    stop();
    if (earned > 0) addGold(earned);
    root.querySelector('#mgBox')!.innerHTML = `<p class="mg-res d">${got}개 주웠어요</p><p class="mg-res2 d num">+${fmt(earned)} G</p>
      <button class="btn" data-again>한 번 더</button>`;
    root.querySelector('#mgGrid')!.innerHTML = '';
  };
  const start = () => {
    left = ROUND_MS; combo = 0; got = 0; earned = 0; running = true;
    root.querySelector('#mgBox')!.innerHTML = `<div class="mg-hud"><span>남은 시간 <b id="mgTime" class="d num"></b></span><span>번 돈 <b id="mgGot" class="d num"></b></span><span id="mgCombo" class="mg-combo d"></span></div>`;
    light(); paintHud();
    timer = window.setInterval(() => { left -= 200; if (left <= 0) { left = 0; paintHud(); end(); } else paintHud(); }, 200);
    spawn = window.setInterval(() => { if (!running) return; if (lit < 0) light(); }, 420);
  };

  const h = openSheet({
    title: '동전 줍기',
    onClose: stop,
    live: false,
    render: () => `
      <div id="mg" class="mg">
        <p class="mg-help">나타나는 동전을 눌러 주워요. 동전 하나에 ${fmt(value)} G, 연속으로 주우면 보상이 늘어요. 횟수 제한은 없어요.</p>
        <div id="mgBox" class="mg-box"><button class="btn" data-start>시작하기</button></div>
        <div id="mgGrid" class="mg-grid"></div>
        <p class="mg-foot">지금 가진 골드 <b class="num">${fmt(state.gold)}</b></p>
      </div>`,
    bind: (body) => {
      root = body.querySelector('#mg') as HTMLElement;
      if (root.dataset.bound) return; root.dataset.bound = '1';
      paintGrid();
      root.addEventListener('click', (e) => {
        const t = e.target as HTMLElement;
        if (t.closest('[data-start],[data-again]')) { start(); return; }
        const hole = t.closest<HTMLElement>('[data-h]');
        if (!hole || !running) return;
        if (Number(hole.dataset.h) === lit) {
          combo += 1; got += 1; earned += Math.round(value * Math.min(2, 1 + combo * 0.1));
          lit = -1; clearTimeout(litTimer); paintGrid(); paintHud();
        } else { combo = 0; paintHud(); }
      });
    },
  });
  void h;
}
