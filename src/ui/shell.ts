// 앱 뼈대: 하단 탭(내 집 · 마을 · 서버 채팅), 화면 전환, 주소로 바로 열기(?view=, ?sheet=)
import { TABS } from '../strings';
import { icon } from './icons';
import { bus } from './bus';
import { onChange } from '../state';
import { pendingCount } from '../todos';
import { friends } from '../net/friends';
import { openStore, openBuild, openLand, openFriend, openHouseUpgrade } from './sheets/town';
import { openInventory } from './sheets/inventory';
import { openTodo } from './sheets/todo';
import { openSettings } from './sheets/settings';
import { openMinigame } from './sheets/minigame';
import { showAlerts } from './screens/village';

export type View = 'home' | 'village' | 'chat';
const ORDER: View[] = ['home', 'village', 'chat'];
const ICON = { home: 'house', village: 'village', chat: 'chat' } as const;
let current: View = 'village';

export function go(v: View) {
  current = v;
  for (const k of ORDER) document.getElementById(`screen-${k}`)!.classList.toggle('on', k === v);
  document.querySelectorAll<HTMLButtonElement>('#tabs button').forEach((b) => {
    if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (v === 'village') { window.dispatchEvent(new Event('resize')); showAlerts(); }
}

export function initShell() {
  const tabs = document.getElementById('tabs')!;
  tabs.innerHTML = ORDER.map((k) => `<button type="button" data-v="${k}"><span class="tab-ic">${icon(ICON[k], 28)}</span><span>${TABS[k]}</span></button>`).join('');
  tabs.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button'); if (b) go(b.dataset.v as View); });
  onChange(() => { /* 탭 배지가 필요해지면 여기서 갱신 */ void pendingCount; });

  bus.on('goto', (v: View) => go(v));
  bus.on('tap:house', () => { if (current === 'village') go('home'); else openHouseUpgrade(); });
  bus.on('tap:store', (i: number) => openStore(i));
  bus.on('tap:lot', () => openBuild());
  bus.on('tap:sale', () => openLand());
  bus.on('tap:friend', (f) => openFriend(f ?? friends[0]));

  // 주소로 바로 열기 (화면 확인·공유용): ?view=home|village|chat  &sheet=inventory|todo|settings|land|build|minigame
  const q = new URLSearchParams(location.search);
  const v = q.get('view') as View | null;
  go(v && ORDER.includes(v) ? v : 'village');
  const sheet = q.get('sheet');
  const sheets: Record<string, () => void> = { inventory: openInventory, todo: openTodo, settings: openSettings, land: openLand, build: openBuild, minigame: openMinigame };
  if (sheet && sheets[sheet]) setTimeout(sheets[sheet], 350);
}
