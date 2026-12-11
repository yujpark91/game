// 마을 화면 위에 떠 있는 정보 (이름·설정·재화·할 일 알림). 지도 자체는 src/map 에 있다.
import { state, profile, onChange } from '../../state';
import { TXT } from '../../strings';
import { compact } from '../../economy';
import { pendingList, pendingCount } from '../../todos';
import { icon } from '../icons';
import { avatar } from '../art';
import { esc, onTap } from '../dom';
import { bus } from '../bus';
import { openInventory } from '../sheets/inventory';
import { openSettings } from '../sheets/settings';
import { openTodo } from '../sheets/todo';

let hud!: HTMLElement;

function render() {
  const n = pendingCount();
  hud.querySelector('#hudTop')!.innerHTML = `
    <button class="me-chip" data-me aria-label="내 프로필과 설정 열기">${avatar(profile.name, 30)}<span class="d me-name">${esc(profile.name)}</span></button>
    <button class="icon-btn mini" data-me aria-label="설정">${icon('gear', 20)}</button>
    <span class="hud-gap"></span>
    <button class="pill" data-inv aria-label="골드 ${state.gold}, 보유 아이템 열기">${icon('coin', 24)}<b class="d num">${compact(state.gold)}</b></button>
    <button class="pill" data-inv aria-label="토큰 ${state.tokens}개, 보유 아이템 열기">${icon('gem', 24)}<b class="d num">${state.tokens}</b></button>`;
  const fab = hud.querySelector('#todoFab')!;
  fab.setAttribute('aria-label', n ? `할 일 열기, ${n}개 남음` : '할 일 열기');
  fab.querySelector('.badge')!.textContent = n ? String(n) : '';
  fab.classList.toggle('has', n > 0);
}

// ---- 카카오톡 알림처럼 위에서 내려오는 할 일 알림 (계획했는데 안 한 것 하나당 하나) ----
let lastAlert = 0;
const MAX_BANNERS = 4;
export function showAlerts(force = false) {
  if (!force && Date.now() - lastAlert < 3 * 60_000) return;
  const list = pendingList();
  if (!list.length) return;
  lastAlert = Date.now();
  const box = hud.querySelector<HTMLElement>('#banners')!;
  const shown = list.slice(0, MAX_BANNERS);
  const items = shown.map((p) => ({ title: p.title, body: TXT.alertBody }));
  if (list.length > shown.length) items.push({ title: `외 ${list.length - shown.length}개`, body: '할 일이 더 남아 있어요' });
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.className = 'banner'; b.type = 'button';
    b.innerHTML = `<span class="b-ic" aria-hidden="true">📝</span><span class="b-tx"><span class="b-ti">${TXT.alertTitle}</span><span class="b-bd">${esc(it.title)} · ${it.body}</span></span><span class="b-tm">지금</span>`;
    b.addEventListener('click', () => { b.remove(); openTodo(); });
    setTimeout(() => { box.append(b); requestAnimationFrame(() => b.classList.add('in')); }, i * 260);
    setTimeout(() => { b.classList.remove('in'); setTimeout(() => b.remove(), 300); }, 5200 + i * 260);
  });
}

export const clearAlerts = () => document.querySelectorAll('#banners .banner').forEach((b) => b.remove());

export function initVillageHud() {
  bus.on('sheet', clearAlerts); // 창이 열리면 알림은 치운다
  hud = document.getElementById('hud')!;
  hud.innerHTML = `<div class="hud-top" id="hudTop"></div><div class="banners" id="banners"></div>
    <button class="todo-fab" id="todoFab" aria-label="할 일 열기"><span class="fab-emoji" aria-hidden="true">📝</span><span class="badge"></span></button>`;
  onTap(hud, '[data-me]', openSettings);
  onTap(hud, '[data-inv]', openInventory);
  onTap(hud, '#todoFab', openTodo);
  onChange(render);
  render();
}
