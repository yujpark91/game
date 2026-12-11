// 마을 지도에서 건물·땅을 눌렀을 때 뜨는 작은 창들: 땅 사기, 가게 짓기·올리기, 친구 집 보기.
import { state } from '../../state';
import { storeName } from '../../strings';
import {
  houseUpgradeCost, storeUpgradeCost, storeBuildCost, storeIncomeWithHouse, MAX_PLOTS, MAX_STORES, type Cost,
} from '../../economy';
import { buyLand, buildStore, upgradeStore, upgradeHouse, freePlots, currentLandQuote } from '../../actions';
import { fmt, onTap, esc } from '../dom';
import { openSheet, toast } from '../sheet';
import { icon } from '../icons';
import type { Friend } from '../../net/friends';

/** 비용 한 줄: 모자란 재화는 빨갛게 표시 */
export function costLine(c: Cost | { contracts?: number; gold: number; tokens?: number }) {
  const bits: string[] = [];
  const t = (c as Cost).tokens, k = (c as { contracts?: number }).contracts;
  if (t) bits.push(`<span class="cost ${state.tokens < t ? 'lack' : ''}">${icon('gem', 18)}<b class="num">${fmt(t)}</b></span>`);
  if (k) bits.push(`<span class="cost ${state.contracts < k ? 'lack' : ''}">${icon('scroll', 18)}<b class="num">${fmt(k)}</b></span>`);
  if (c.gold) bits.push(`<span class="cost ${state.gold < c.gold ? 'lack' : ''}">${icon('coin', 18)}<b class="num">${fmt(c.gold)}</b></span>`);
  return `<div class="cost-line">${bits.join('')}</div>`;
}

export function openLand() {
  openSheet({
    title: '판매 중인 땅',
    render: () => {
      if (state.plotsBought >= MAX_PLOTS) return `<p class="town-p">살 수 있는 땅을 모두 샀어요.</p>`;
      const q = currentLandQuote();
      const can = state.contracts >= q.contracts && state.gold >= q.gold;
      return `
        <p class="town-p">내 땅 ${state.plotsBought}칸 · 빈 땅 ${Math.max(0, freePlots())}칸</p>
        ${q.boom ? `<p class="town-boom">개발 호재로 땅값이 많이 올랐어요. 며칠 지나면 내려와요.</p>` : ''}
        ${costLine(q)}
        <p class="town-note">땅값은 많이 살수록, 마을이 클수록 오르고 날마다 조금씩 움직여요.</p>
        <button class="btn" data-buy ${can ? '' : 'aria-disabled="true"'}>땅 사기</button>`;
    },
    bind: (root, close) => {
      if (root.dataset.bound) return; root.dataset.bound = '1';
      onTap(root, '[data-buy]', () => { const r = buyLand(); toast(r.msg); if (r.ok) close(); });
    },
  });
}

export function openBuild() {
  openSheet({
    title: '가게 짓기',
    render: () => {
      const c = storeBuildCost(state.storeLevels.length);
      if (!c) return `<p class="town-p">가게를 ${MAX_STORES}채까지 모두 지었어요.</p>`;
      const noPlot = freePlots() <= 0;
      const can = !noPlot && state.tokens >= c.tokens && state.gold >= c.gold;
      return `
        <p class="town-p">${storeName(state.storeLevels.length)}을(를) 지어요. 가게는 땅 한 칸에 한 채예요.</p>
        ${costLine(c)}
        ${noPlot ? `<p class="town-boom">빈 땅이 없어요. 먼저 땅을 사야 해요.</p>` : ''}
        <button class="btn" data-build ${can ? '' : 'aria-disabled="true"'}>짓기</button>`;
    },
    bind: (root, close) => {
      if (root.dataset.bound) return; root.dataset.bound = '1';
      onTap(root, '[data-build]', () => { const r = buildStore(); toast(r.msg); if (r.ok) close(); });
    },
  });
}

export function openStore(i: number) {
  openSheet({
    title: storeName(i),
    render: () => {
      const lv = state.storeLevels[i] ?? 1;
      const c = storeUpgradeCost(lv, state.houseLevel);
      const next = lv < 100 ? storeIncomeWithHouse(lv + 1, state.houseLevel) - storeIncomeWithHouse(lv, state.houseLevel) : 0;
      return `
        <p class="town-p">Lv.${lv} · 초당 +${fmt(storeIncomeWithHouse(lv, state.houseLevel))} G</p>
        ${c ? `${costLine(c)}<p class="town-note">올리면 초당 +${next.toFixed(next < 10 ? 1 : 0)} G 늘어요.</p>
        <button class="btn" data-up ${state.gold >= c.gold ? '' : 'aria-disabled="true"'}>레벨 올리기</button>`
           : `<p class="town-note">${lv >= state.houseLevel ? '내 집 레벨보다 높게 올릴 수 없어요. 내 집을 먼저 올려 주세요.' : '최고 레벨이에요.'}</p>`}`;
    },
    bind: (root) => {
      if (root.dataset.bound) return; root.dataset.bound = '1';
      onTap(root, '[data-up]', () => toast(upgradeStore(i).msg));
    },
  });
}

export function openHouseUpgrade() {
  openSheet({
    title: '내 집',
    render: () => {
      const c = houseUpgradeCost(state.houseLevel);
      return `
        <p class="town-p">Lv.${state.houseLevel}${c ? '' : ' (최고)'} · 집 레벨이 오를 때마다 모든 가게 수입이 1%씩 늘어요.</p>
        ${c ? `${costLine(c)}<button class="btn" data-up ${state.tokens >= c.tokens && state.gold >= c.gold ? '' : 'aria-disabled="true"'}>집 올리기</button>` : ''}`;
    },
    bind: (root) => {
      if (root.dataset.bound) return; root.dataset.bound = '1';
      onTap(root, '[data-up]', () => toast(upgradeHouse().msg));
    },
  });
}

export function openFriend(f: Friend) {
  openSheet({
    title: `${f.name}의 집`,
    render: () => `
      <p class="town-p">${esc(f.name)} · 집 Lv.${f.houseLevel} · 가게 ${f.stores}채</p>
      <p class="town-note">${f.online ? '지금 접속 중이에요.' : '지금은 접속하지 않았어요.'}</p>`,
  });
}
