// '서버 채팅' 탭
import { profile, state } from '../../state';
import { sendMessage, watchMessages, myChatUid, type Msg } from '../../net/chat';
import { esc, $ } from '../dom';
import { icon } from '../icons';
import { bus } from '../bus';

let root!: HTMLElement;
let msgs: Msg[] = [];
let error = '';
let off: (() => void) | null = null;

const time = (ms: number) => new Date(ms).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

function paintList() {
  const list = $('#chatList', root);
  const stick = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  list.innerHTML = error
    ? `<p class="chat-empty">${esc(error)}</p>`
    : msgs.length
      ? msgs.map((m) => { const mine = m.uid === myChatUid(); return `<div class="msg ${mine ? 'mine' : ''}">${mine ? '' : `<span class="who">${esc(m.name)}</span>`}<div class="bub-row">${mine ? `<small>${time(m.at)}</small>` : ''}<p class="bub">${esc(m.text)}</p>${mine ? '' : `<small>${time(m.at)}</small>`}</div></div>`; }).join('')
      : `<p class="chat-empty">아직 대화가 없어요. 첫 인사를 남겨 보세요.</p>`;
  if (stick) list.scrollTop = list.scrollHeight;
}

async function start() {
  off?.(); msgs = []; error = '';
  off = await watchMessages((m) => { msgs = m; error = ''; paintList(); }, (e) => {
    console.warn('[chat]', e);
    error = '채팅을 불러올 수 없어요. Firebase 보안 규칙에 채팅(messages) 규칙을 게시해야 해요.';
    paintList();
  });
}

export function initChat() {
  root = document.getElementById('screen-chat')!;
  root.innerHTML = `<div class="chat">
    <header class="chat-head"><h2 class="d">서버 채팅</h2><span class="chat-sv">${esc(profile.server)} · <span id="chatOn"></span></span></header>
    <div class="chat-list" id="chatList" role="log" aria-live="polite"></div>
    <form class="chat-in" id="chatForm" autocomplete="off">
      <label class="sr-only" for="chatText">메시지</label>
      <input id="chatText" maxlength="200" placeholder="메시지를 입력하세요" />
      <button class="icon-btn send" type="submit" aria-label="보내기">${icon('send', 22)}</button>
    </form></div>`;
  paintList();
  $('#chatForm', root).addEventListener('submit', async (e) => {
    e.preventDefault();
    const i = $<HTMLInputElement>('#chatText', root); const t = i.value; if (!t.trim()) return;
    i.value = '';
    try { await sendMessage(t); } catch (err) { console.warn('[chat] 전송 실패', err); error = '보내지 못했어요. Firebase 규칙을 확인해 주세요.'; paintList(); }
  });
  const upd = () => { $('#chatOn', root).textContent = state.presence === 'on' ? `${state.players}명 접속 중` : '연결 안 됨'; };
  upd(); bus.on('friends', upd);
  bus.on('profile', () => { root.querySelector('.chat-sv')!.firstChild!.textContent = `${profile.server} · `; });
  start();
}
