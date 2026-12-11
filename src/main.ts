import Phaser from 'phaser';
import './theme/base.css';
import './theme/screens.css';
import { applyTheme, theme } from './theme';
import { loadProfile, tickIncome } from './state';
import { load, rollDayIfNeeded } from './todos';
import { BootScene } from './scenes/BootScene';
import { VillageScene } from './map/VillageScene';
import { initShell } from './ui/shell';
import { initVillageHud, showAlerts } from './ui/screens/village';
import { initHome } from './ui/screens/home';
import { initChat } from './ui/screens/chat';
import { startNet } from './net/friends';
import { isDemo, applyDemo } from './demo';

applyTheme();
loadProfile();
load();
if (isDemo()) applyDemo();
initVillageHud();
initHome();
initChat();
initShell();
setInterval(tickIncome, 1000);
setInterval(rollDayIfNeeded, 60_000);

// 지도는 화면 크기에 맞춰 늘어난다 (웹 창 크기가 제각각이므로 고정 크기를 쓰지 않는다)
const DPR = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
const box = () => { const el = document.getElementById('map')!; return { w: Math.max(240, el.clientWidth), h: Math.max(240, el.clientHeight) }; };
const s = box();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'map',
  backgroundColor: theme.color.grass,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: s.w * DPR, height: s.h * DPR },
  scene: [BootScene, VillageScene],
});
let t = 0;
window.addEventListener('resize', () => {
  clearTimeout(t);
  t = window.setTimeout(() => { const b = box(); game.scale.setGameSize(b.w * DPR, b.h * DPR); }, 100);
});

if (!isDemo()) startNet();
setTimeout(() => showAlerts(true), 1200);
