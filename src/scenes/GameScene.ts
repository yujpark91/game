import Phaser from 'phaser';
import { joinRoom, type Room } from '../net/realtime';

export class GameScene extends Phaser.Scene {
  private room?: Room;

  constructor() { super('Game'); }
  create() {
    this.add.text(480, 270, '새 게임 시작!', { fontSize: '48px', color: '#ffffff' }).setOrigin(0.5);

    // 실시간 연동 상태 표시 (주소 뒤에 ?room=이름 을 붙이면 다른 방으로 들어감)
    const status = this.add.text(12, 12, '🔌 서버 연결 중...', { fontSize: '16px', color: '#9aa0b4' });
    const roomId = new URLSearchParams(location.search).get('room') || 'lobby';
    joinRoom(roomId, '플레이어')
      .then((room) => {
        this.room = room;
        room.onPlayers((players) => {
          if (!status.active) return;
          status.setText(`🟢 실시간 연결됨 · 방 ${roomId} · 접속 ${players.length}명`).setColor('#7ee2a8');
        });
      })
      .catch((e) => {
        console.warn('[realtime] 연결 실패', e);
        if (status.active) status.setText('🔴 서버 연결 실패').setColor('#ff8080');
      });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.room?.leave(); });
  }
  update(_time: number, _delta: number) {}
}
