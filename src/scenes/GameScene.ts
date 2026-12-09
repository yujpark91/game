import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }
  create() {
    this.add.text(480, 270, '새 게임 시작!', { fontSize: '48px', color: '#ffffff' }).setOrigin(0.5);
  }
  update(_time: number, _delta: number) {}
}
