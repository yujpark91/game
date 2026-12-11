// 할 일 창: 주요 할 일(위) → 일반 할 일(아래) 순. 끝낸 건 회색 + 줄.
import { TXT } from '../../strings';
import { TOKENS_PER_MAIN, MAIN_WAIT_MIN } from '../../economy';
import {
  todos, mainStatus, waitMinutes, mainDoneCount, normalDoneCount, normalLeft, mainLeft, MAIN_TOTAL, NORMAL_DAILY_LIMIT,
  completeMain, completeNormal, addNormal, planMain, undo, canUndo,
} from '../../todos';
import { esc, onTap, $ } from '../dom';
import { openSheet, toastAction, toast } from '../sheet';
import { icon } from '../icons';

const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

const check = (state: 'open' | 'done' | 'wait') =>
  `<span class="chk ${state}" aria-hidden="true">${state === 'done' ? '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 9.5 7.5 13 14 5.5" stroke="#4b3f36" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : state === 'wait' ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.8"/><path d="M8 4.5V8l2.2 1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' : ''}</span>`;

function mainRows() {
  if (!todos.main.length) return `<li class="todo-empty">아직 계획한 주요 할 일이 없어요.</li>`;
  return todos.main.map((t) => {
    const st = mainStatus(t);
    const btn = st === 'ready'
      ? `<button class="todo-chk" data-main="${t.id}" aria-label="${esc(t.title)} 완료하기">${check('open')}</button>`
      : `<span class="todo-chk">${check(st)}</span>`;
    const meta = st === 'done' ? `${fmtTime(t.doneAt!)} 완료` : st === 'wait' ? `${waitMinutes(t)}분 뒤 완료할 수 있어요` : '지금 완료할 수 있어요';
    return `<li class="todo-row ${st}">${btn}<div class="todo-t"><span class="todo-name">${esc(t.title)}</span><small>${meta}</small></div><span class="tag">${icon('gem', 16)}+${TOKENS_PER_MAIN}</span></li>`;
  }).join('');
}

function normalRows() {
  if (!todos.normal.length) return `<li class="todo-empty">일반 할 일을 추가해 보세요.</li>`;
  return todos.normal.map((t) => {
    const btn = t.doneAt ? `<span class="todo-chk">${check('done')}</span>` : `<button class="todo-chk" data-normal="${t.id}" aria-label="${esc(t.title)} 완료하기">${check('open')}</button>`;
    return `<li class="todo-row ${t.doneAt ? 'done' : ''}">${btn}<div class="todo-t"><span class="todo-name">${esc(t.title)}</span></div>${t.doneAt && t.won ? `<span class="tag win">${icon('scroll', 16)}당첨</span>` : ''}</li>`;
  }).join('');
}

function finish(msg: string | null) {
  if (!msg) return;
  toastAction(msg, '되돌리기', () => { if (canUndo()) undo(); }, 6000);
}

export function openTodo() {
  openSheet({
    title: TXT.todoTitle,
    render: () => `
      <div class="todo-sec-h"><h3 class="d">${TXT.mainTodo}</h3><span class="num">${mainDoneCount()}/${MAIN_TOTAL}</span></div>
      <ul class="todo-list">${mainRows()}</ul>
      ${mainLeft() > 0 ? `
      <form class="todo-add" id="planForm" autocomplete="off">
        <label class="sr-only" for="planIn">주요 할 일 계획하기</label>
        <input id="planIn" maxlength="30" placeholder="주요 할 일 계획하기 (${mainLeft()}개 남음)" />
        <button class="btn small" type="submit">계획</button>
      </form>
      <p class="todo-hint">계획하고 ${MAIN_WAIT_MIN}분이 지나면 완료할 수 있어요. 3개를 다 계획하면 토지 계약서를 받아요.</p>` : ''}
      <div class="todo-sec-h"><h3 class="d">${TXT.normalTodo}</h3><span class="num">${normalDoneCount()}/${NORMAL_DAILY_LIMIT}</span></div>
      <ul class="todo-list">${normalRows()}</ul>
      <form class="todo-add" id="addForm" autocomplete="off">
        <label class="sr-only" for="addIn">새 일반 할 일</label>
        <input id="addIn" maxlength="30" placeholder="${normalLeft() > 0 ? `일반 할 일 추가 (${normalLeft()}개 남음)` : '오늘 추가할 수 있는 만큼 다 썼어요'}" ${normalLeft() > 0 ? '' : 'disabled'} />
        <button class="btn small" type="submit" ${normalLeft() > 0 ? '' : 'disabled'}>추가</button>
      </form>
      <p class="todo-hint">일반 할 일은 끝낼 때마다 50% 확률로 토지 계약서가 나와요.</p>`,
    bind: (root) => {
      if (root.dataset.bound) return; root.dataset.bound = '1'; // 이벤트는 한 번만 연결 (내용만 다시 그려진다)
      onTap(root, '[data-main]', (el) => finish(completeMain(el.dataset.main!)));
      onTap(root, '[data-normal]', (el) => finish(completeNormal(el.dataset.normal!)));
      root.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target as HTMLFormElement;
        if (f.id === 'planForm') { const i = $<HTMLInputElement>('#planIn', root); const m = planMain(i.value); if (m) toast(m); }
        if (f.id === 'addForm') { const i = $<HTMLInputElement>('#addIn', root); addNormal(i.value); }
      });
    },
  });
}
