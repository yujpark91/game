// 같은 서버 친구 목록 (접속 안 한 친구도 마지막으로 알려 준 집 정보로 남아 있다)
import { joinRoom, type Room } from './realtime';
import { state, profile, emit, onChange } from '../state';
import { bus } from '../ui/bus';

export interface Friend { uid: string; name: string; houseLevel: number; stores: number; online: boolean }

export const friends: Friend[] = [];
export let room: Room | null = null;

const mine = () => ({ name: profile.name, houseLevel: state.houseLevel, stores: state.storeLevels.length });

export async function startNet() {
  try {
    room = await joinRoom(profile.server, profile.name, mine());
    room.onPlayers((players) => {
      friends.length = 0;
      for (const p of players) {
        if (p.isMe) continue;
        const s = p.state as Record<string, unknown>;
        friends.push({
          uid: p.uid, name: p.name || '이름 없음',
          houseLevel: Number(s.houseLevel) || 1, stores: Number(s.stores) || 1, online: p.online,
        });
      }
      friends.sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
      state.presence = 'on'; state.players = players.filter((p) => p.online).length;
      emit(); bus.emit('friends');
    }, { includeOffline: true });
    // 내 집 정보가 바뀌면 친구들에게도 알린다
    let sig = '';
    onChange(() => {
      const m = mine(); const s = `${m.houseLevel}|${m.stores}`;
      if (s !== sig) { sig = s; room?.setState({ houseLevel: m.houseLevel, stores: m.stores }); }
    });
    bus.on('profile', () => { room?.setName(profile.name); room?.setState(mine()); });
  } catch (e) {
    console.warn('[realtime] 연결 실패', e);
    state.presence = 'off'; emit();
  }
}
