import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    // 에셋 로딩은 여기에서 (public/assets 사용)
  }
  create() { this.scene.start('Game'); }
}
