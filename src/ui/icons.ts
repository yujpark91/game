// 아이콘: 전부 같은 방식(색 면 + 같은 계열의 진한 테두리 2px + 하이라이트)으로 그린 손맛 아이콘.
// 새 아이콘을 추가할 때도 이 방식을 지켜 주세요. 색은 theme.ts 에서 옵니다.
import { theme } from '../theme';

const c = theme.color;
type Name = 'coin' | 'gem' | 'scroll' | 'bomb' | 'house' | 'village' | 'chat' | 'gear' | 'close' | 'plus' | 'send' | 'sprout';

const W = (inner: string, size: number, label = '') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke-linejoin="round" stroke-linecap="round" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

const art: Record<Name, string> = {
  coin: `<circle cx="16" cy="16" r="12.5" fill="${c.gold}" stroke="${c.goldEdge}" stroke-width="2"/>
    <circle cx="16" cy="16" r="8" fill="none" stroke="${c.goldEdge}" stroke-width="1.6" opacity=".55"/>
    <path d="M10.5 10.5a8 8 0 0 1 5-2.3" stroke="#fff" stroke-width="2" opacity=".8"/>`,
  gem: `<path d="M9 5h14l5 7-12 15L4 12z" fill="${c.token}" stroke="${c.tokenEdge}" stroke-width="2"/>
    <path d="M4 12h24M12 5l-2 7 6 15M20 5l2 7-6 15" stroke="${c.tokenEdge}" stroke-width="1.4" opacity=".6"/>
    <path d="M10.5 7.5 9 11" stroke="#fff" stroke-width="2" opacity=".85"/>`,
  scroll: `<path d="M8 6h15a3 3 0 0 1 3 3v14a3 3 0 0 0 3 3H11a3 3 0 0 1-3-3z" fill="${c.contract}" stroke="${c.contractEdge}" stroke-width="2"/>
    <path d="M8 6a3 3 0 0 0-3 3v2h3M12 12h10M12 16h10M12 20h6" stroke="${c.contractEdge}" stroke-width="1.8"/>
    <circle cx="22" cy="22" r="3.2" fill="${c.danger}" stroke="${c.dangerEdge}" stroke-width="1.6"/>`,
  bomb: `<circle cx="14.5" cy="19" r="9.5" fill="${c.bomb}" stroke="#3a3540" stroke-width="2"/>
    <path d="M20 11.5l3-3.5" stroke="#3a3540" stroke-width="2.4"/>
    <path d="M25 5l1.2 2.6 2.6 1.2-2.6 1.2L25 12.6l-1.2-2.6-2.6-1.2 2.6-1.2z" fill="${c.gold}" stroke="${c.goldEdge}" stroke-width="1.2"/>
    <path d="M9.5 15.5a6 6 0 0 1 3.5-2.8" stroke="#fff" stroke-width="2" opacity=".6"/>`,
  house: `<path d="M5 15 16 5l11 10" fill="${c.roofs[0]}" stroke="#c9644f" stroke-width="2"/>
    <path d="M7.5 14v12.5h17V14" fill="#fff4dd" stroke="${c.paperEdge}" stroke-width="2"/>
    <path d="M5 15 16 5l11 10z" fill="${c.roofs[0]}" stroke="#c9644f" stroke-width="2"/>
    <rect x="13" y="19" width="6" height="7.5" rx="1.5" fill="#c58f62" stroke="#9c6b43" stroke-width="1.6"/>`,
  village: `<path d="M3 17 9.5 11 16 17" fill="${c.roofs[1]}" stroke="#4f86bd" stroke-width="2"/>
    <path d="M5 16.5v9h9v-9" fill="#fff4dd" stroke="${c.paperEdge}" stroke-width="2"/>
    <rect x="8" y="20" width="3.4" height="5.5" rx="1" fill="#c58f62"/>
    <circle cx="23.5" cy="13" r="6" fill="${c.grassDeep}" stroke="#74b05b" stroke-width="2"/>
    <path d="M23.5 18.5v8" stroke="#9c6b43" stroke-width="2.4"/>`,
  chat: `<path d="M6 6h20a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H15l-6 5v-5H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z" fill="${c.sub}" stroke="${c.subEdge}" stroke-width="2"/>
    <circle cx="11" cy="14.5" r="1.7" fill="${c.ink}"/><circle cx="16" cy="14.5" r="1.7" fill="${c.ink}"/><circle cx="21" cy="14.5" r="1.7" fill="${c.ink}"/>`,
  gear: `<path d="M16 3.5l2.2 2.4 3.2-.7.9 3.1 3.1.9-.7 3.2L27 16l-2.3 2.2.7 3.2-3.1.9-.9 3.1-3.2-.7L16 28.5l-2.2-2.4-3.2.7-.9-3.1-3.1-.9.7-3.2L5 16l2.3-2.2-.7-3.2 3.1-.9.9-3.1 3.2.7z" fill="${c.sub}" stroke="${c.subEdge}" stroke-width="2"/>
    <circle cx="16" cy="16" r="4.2" fill="${c.paper}" stroke="${c.subEdge}" stroke-width="2"/>`,
  close: `<path d="M9 9l14 14M23 9 9 23" stroke="${c.ink}" stroke-width="3"/>`,
  plus: `<path d="M16 8v16M8 16h16" stroke="${c.ink}" stroke-width="3.2"/>`,
  send: `<path d="M5 15.5 27 6l-6 21-5-8z" fill="${c.paper}" stroke="${c.ink}" stroke-width="2.2"/><path d="m16 19 11-13" stroke="${c.ink}" stroke-width="2"/>`,
  sprout: `<path d="M16 27V15" stroke="#74b05b" stroke-width="2.6"/>
    <path d="M16 16c-6 0-9-3-9-8 6 0 9 3 9 8zM16 18c5 0 8-2.500 8-7-5 0-8 2.500-8 7z" fill="${c.grassDeep}" stroke="#74b05b" stroke-width="2"/>`,
};

export const icon = (name: Name, size = 24, label = '') => W(art[name], size, label);
export type IconName = Name;
