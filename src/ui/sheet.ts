// 아래에서 올라오는 창(시트). 인벤토리·할 일·설정 같은 창은 모두 이걸로 연다.
import { onChange } from '../state';
import { icon } from './icons';
import { esc } from './dom';
import { bus } from './bus';

let cur: { close: () => void } | null = null;

export interface SheetOpts {
  title: string;
  /** 내용 HTML. 값이 바뀔 때마다 다시 호출되어 갱신된다 */
  render: () => string;
  /** 내용이 그려질 때마다 호출: 이벤트 연결 등 (root = 시트 본문) */
  bind?: (root: HTMLElement, close: () => void) => void;
  onClose?: () => void;
  /** false 면 값이 바뀌어도 다시 그리지 않는다 (미니게임처럼 자체 화면을 가진 창) */
  live?: boolean;
}

export function openSheet(o: SheetOpts) {
  cur?.close();
  const host = document.getElementById('sheetHost')!;
  const back = document.createElement('div'); back.className = 'sheet-backdrop';
  const sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', o.title);
  sheet.innerHTML = `<div class="sheet-head"><h2>${esc(o.title)}</h2><button class="icon-btn" data-x aria-label="닫기">${icon('close', 20)}</button></div><div class="sheet-body"></div>`;
  host.append(back, sheet);
  const body = sheet.querySelector<HTMLElement>('.sheet-body')!;
  const prevFocus = document.activeElement as HTMLElement | null;

  const paint = () => {
    // 입력 중인 글자를 잃지 않도록 다시 그리기 전에 저장해 둔다
    const a = document.activeElement as HTMLInputElement | null;
    const keep = a && body.contains(a) && a.id ? { id: a.id, v: a.value, s: a.selectionStart } : null;
    body.innerHTML = o.render();
    o.bind?.(body, close);
    if (keep) { const n = body.querySelector<HTMLInputElement>('#' + keep.id); if (n) { n.value = keep.v; n.focus(); try { n.setSelectionRange(keep.s, keep.s); } catch { /* 숫자 입력 등 */ } } }
  };
  const off = o.live === false ? () => {} : onChange(paint);
  paint();
  requestAnimationFrame(() => { back.classList.add('in'); sheet.classList.add('in'); });

  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  let closed = false;
  function close() {
    if (closed) return; closed = true;
    off(); document.removeEventListener('keydown', onKey);
    back.classList.remove('in'); sheet.classList.remove('in');
    setTimeout(() => { back.remove(); sheet.remove(); }, 220);
    if (cur === handle) cur = null;
    o.onClose?.(); prevFocus?.focus?.();
  }
  back.addEventListener('click', close);
  sheet.querySelector('[data-x]')!.addEventListener('click', close);
  const handle = { close };
  cur = handle;
  sheet.tabIndex = -1; sheet.focus({ preventScroll: true }); // 키보드 사용자용: 창으로 초점 이동 (입력칸을 자동으로 눌러 키보드가 뜨는 일은 없게)
  bus.emit('sheet');
  return handle;
}
export const closeSheet = () => cur?.close();

export function toast(msg: string, ms = 2200) {
  const host = document.getElementById('toastHost')!;
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  host.append(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 250); }, ms);
}

/** 되돌리기 같은 버튼이 달린 알림 */
export function toastAction(msg: string, label: string, fn: () => void, ms = 5000) {
  const host = document.getElementById('toastHost')!;
  const t = document.createElement('div'); t.className = 'toast act';
  t.innerHTML = `<span></span><button type="button"></button>`;
  t.querySelector('span')!.textContent = msg;
  const b = t.querySelector('button')!; b.textContent = label;
  const kill = () => { t.classList.remove('in'); setTimeout(() => t.remove(), 250); };
  b.addEventListener('click', () => { fn(); kill(); });
  host.append(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(kill, ms);
}
