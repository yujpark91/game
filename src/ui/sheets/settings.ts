// 프로필·설정 창: 이름 바꾸기, 서버 바꾸기. (서버는 거의 안 바꾸므로 탭이 아니라 여기에 둔다)
import { profile, saveProfile, state } from '../../state';
import { TXT } from '../../strings';
import { esc, $ } from '../dom';
import { openSheet, toast } from '../sheet';
import { bus } from '../bus';

export function openSettings() {
  openSheet({
    title: '내 프로필 · 설정',
    render: () => `
      <form id="setForm" class="set-form" autocomplete="off">
        <label class="set-l d" for="setName">내 이름</label>
        <input id="setName" maxlength="8" value="${esc(profile.name)}" />
        <label class="set-l d" for="setServer">서버</label>
        <input id="setServer" maxlength="20" value="${esc(profile.server)}" />
        <p class="set-hint">${state.presence === 'on' ? `지금 ${state.players}명이 접속해 있어요.` : '서버에 연결되지 않았어요.'} 서버를 바꾸면 게임이 다시 시작돼요.</p>
        <button class="btn" type="submit">저장</button>
      </form>`,
    bind: (root, close) => {
      if (root.dataset.bound) return; root.dataset.bound = '1';
      root.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = $<HTMLInputElement>('#setName', root).value.trim() || TXT.defaultName;
        const server = $<HTMLInputElement>('#setServer', root).value.trim().replace(/\s+/g, '-') || 'lobby';
        const serverChanged = server !== profile.server;
        profile.name = name; profile.server = server; saveProfile();
        bus.emit('profile');
        close();
        if (serverChanged) { location.replace(location.pathname + '?room=' + encodeURIComponent(server)); return; }
        toast('저장했어요');
      });
    },
  });
}
