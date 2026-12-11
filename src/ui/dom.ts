export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
import { commas } from '../economy';
export const fmt = (n: number) => commas(n);
/** 이벤트 위임: root 안에서 selector 에 맞는 요소를 누르면 fn 실행 */
export function onTap(root: HTMLElement, selector: string, fn: (el: HTMLElement, e: Event) => void) {
  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>(selector);
    if (el && root.contains(el)) fn(el, e);
  });
}
