// '내 집' 탭: 집 올리기, 가게 관리, 가게 수익 수령, 미니게임, 땅 보기.
// 칸(섹션) 단위로 함수가 나뉘어 있어서, 바꾸고 싶은 칸의 함수만 고치면 됩니다.
import { state, profile, collect, onChange, onTick, accrualCap } from '../../state';
import { storeName } from '../../strings';
import { houseUpgradeCost, storeUpgradeCost, storeBuildCost, storeIncomeWithHouse, compact, MAX_STORES } from '../../economy';
import { freePlots, minigameCoinValue } from '../../actions';
import { save } from '../../todos';
import { houseArt, shopArt, roofFor } from '../art';
import { icon } from '../icons';
import { fmt, onTap, esc } from '../dom';
import { toast } from '../sheet';
import { costLine, openBuild, openHouseUpgrade, openStore, openLand } from '../sheets/town';
import { openMinigame } from '../sheets/minigame';
import { bus } from '../bus';

let root!: HTMLElement;

const secHouse = () => {
  const c = houseUpgradeCost(state.houseLevel);
  return `<section class="home-hero">
    <div class="hero-art">${houseArt(state.houseLevel, roofFor(profile.name), 190)}</div>
    <div class="hero-info"><h2 class="d">${esc(profile.name)}의 집</h2><span class="lv d">Lv.${state.houseLevel}</span></div>
    ${c ? `<div class="hero-up">${costLine(c)}<button class="btn" data-house>집 올리기</button></div><p class="hero-note">집 레벨이 오를 때마다 모든 가게 수입이 1%씩 늘어요.</p>`
        : `<p class="hero-note">집이 최고 레벨이에요.</p>`}
  </section>`;
};

const secIncome = () => {
  const pct = Math.min(100, (state.accrued / accrualCap()) * 100);
  return `<section class="home-income">
    <div class="inc-main"><span class="inc-l">쌓인 가게 수익</span><b class="d num inc-v" id="incAmt">+${fmt(state.accrued)} G</b>
      <div class="gauge" aria-hidden="true"><i id="incFill" style="width:${pct}%"></i></div>
      <small>초당 +${compact(state.rate)} G · 24시간까지 쌓여요</small></div>
    <button class="btn" data-collect ${state.accrued >= 1 ? '' : 'disabled'}>받기</button>
  </section>`;
};

const secStores = () => {
  const rows = state.storeLevels.map((lv, i) => {
    const c = storeUpgradeCost(lv, state.houseLevel);
    return `<li class="store-row"><button class="store-open" data-store="${i}" aria-label="${storeName(i)} 자세히 보기">
      <span class="store-art">${shopArt(i, lv, 54)}</span>
      <span class="store-t"><b class="d">${storeName(i)}</b><small>Lv.${lv} · 초당 +${fmt(storeIncomeWithHouse(lv, state.houseLevel))} G</small></span></button>
      <button class="btn small ${c && state.gold >= c.gold ? '' : 'sub'}" data-up="${i}" ${c ? '' : 'disabled'}>${c ? `${icon('coin', 16)}${compact(c.gold)}` : lv >= state.houseLevel ? '집 먼저' : '최고'}</button></li>`;
  }).join('');
  const bc = storeBuildCost(state.storeLevels.length);
  const add = bc ? `<li class="store-row add"><button class="store-open" data-build aria-label="새 가게 짓기">
      <span class="store-art plus">${icon('plus', 26)}</span>
      <span class="store-t"><b class="d">새 가게 짓기</b><small>${freePlots() > 0 ? '빈 땅이 있어요' : '빈 땅이 필요해요'}</small></span></button>${costLine(bc)}</li>` : '';
  return `<section class="home-stores"><div class="sec-h"><h3 class="d">내 가게</h3><span class="num">${state.storeLevels.length}/${MAX_STORES}</span></div><ul class="store-list">${rows}${add}</ul></section>`;
};

const secMinigame = () => `
  <section class="home-mg">
    <span class="mg-ic">${icon('coin', 44)}</span>
    <div class="mg-t"><h3 class="d">동전 줍기</h3><p>용돈벌이! 횟수 제한 없이 골드를 벌어요. 한 개에 ${compact(minigameCoinValue())} G</p></div>
    <button class="btn sub" data-mg>하러 가기</button>
  </section>`;

const secLand = () => `
  <section class="home-land"><p>내 땅 <b class="num">${state.plotsBought}</b>칸 · 빈 땅 <b class="num">${Math.max(0, freePlots())}</b>칸 · 토지 계약서 <b class="num">${state.contracts}</b>장</p>
    <button class="btn ghost small" data-land>땅 보기</button></section>`;

function render() {
  const y = root.scrollTop;
  root.innerHTML = `<div class="home-col">${secHouse()}${secIncome()}${secStores()}${secMinigame()}${secLand()}</div>`;
  root.scrollTop = y;
}

export function initHome() {
  root = document.getElementById('screen-home')!;
  render();
  onChange(render);
  onTick(() => { // 매초 숫자만 갱신 (화면 전체를 다시 그리지 않는다)
    const a = root.querySelector('#incAmt'); if (!a) return;
    a.textContent = `+${fmt(state.accrued)} G`;
    (root.querySelector('#incFill') as HTMLElement).style.width = `${Math.min(100, (state.accrued / accrualCap()) * 100)}%`;
    const b = root.querySelector<HTMLButtonElement>('[data-collect]'); if (b) b.disabled = state.accrued < 1;
  });
  onTap(root, '[data-house]', openHouseUpgrade);
  onTap(root, '[data-collect]', () => { const g = collect(); if (g > 0) { save(); toast(`+${fmt(g)} G를 받았어요`); } });
  onTap(root, '[data-store]', (el) => openStore(Number(el.dataset.store)));
  onTap(root, '[data-up]', (el) => openStore(Number(el.dataset.up)));
  onTap(root, '[data-build]', openBuild);
  onTap(root, '[data-mg]', openMinigame);
  onTap(root, '[data-land]', () => { bus.emit('goto', 'village'); openLand(); });
}
