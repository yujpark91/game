import Phaser from 'phaser';
import { theme } from '../theme';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    // 웹폰트가 준비된 뒤에 글자를 그려야 캔버스 글씨가 깨지지 않는다
    const go = () => this.scene.start('Village');
    const f = (s: string) => document.fonts.load(`16px ${s}`);
    Promise.race([
      Promise.all([f(theme.font.display), f(theme.font.body)]),
      new Promise((r) => setTimeout(r, 2500)),
    ]).then(go, go);
  }
}
