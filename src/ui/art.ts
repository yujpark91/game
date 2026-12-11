// 화면(DOM)에 쓰는 집·가게 그림(SVG). 지도에 그려지는 건 src/map/art.ts, 모양은 서로 맞춰 두었다.
import { theme } from '../theme';

const roofs = theme.color.roofs;
export const roofFor = (key: string) => { let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return roofs[h % roofs.length]; };
export const tierOf = (lv: number) => (lv >= 100 ? 4 : lv >= 60 ? 3 : lv >= 30 ? 2 : lv >= 10 ? 1 : 0);

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function houseArt(level: number, roof: string, size = 170) {
  const t = tierOf(level), dark = shade(roof, 0.8), wall = '#fff6e3', wedge = '#e3d2ad';
  const w = 84 + t * 8, x0 = 80 - w / 2;
  const top = 64 - t * 4;
  return `<svg width="${size}" height="${size * 0.86}" viewBox="0 0 160 138" aria-hidden="true">
    <ellipse cx="80" cy="124" rx="${52 + t * 5}" ry="9" fill="#5e7a3a" opacity=".2"/>
    ${t >= 3 ? `<rect x="${x0 - 22}" y="${top + 26}" width="34" height="52" rx="6" fill="${wall}" stroke="${wedge}" stroke-width="3"/><path d="M${x0 - 28} ${top + 30} l17 -16 l17 16z" fill="${roof}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>` : ''}
    ${t >= 1 ? `<rect x="${80 + w / 2 - 26}" y="${top - 18}" width="12" height="26" rx="2" fill="#d9a285" stroke="#b97d63" stroke-width="2.5"/><circle cx="${80 + w / 2 - 20}" cy="${top - 26}" r="5" fill="#fff" opacity=".7"/>` : ''}
    <rect x="${x0}" y="${top + 8}" width="${w}" height="${120 - top - 8}" rx="9" fill="${wall}" stroke="${wedge}" stroke-width="3"/>
    <path d="M${x0 - 10} ${top + 14} L80 ${top - 40 + t * 2} L${x0 + w + 10} ${top + 14}z" fill="${roof}" stroke="${dark}" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M${x0 + 8} ${top + 8} L80 ${top - 32 + t * 2}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
    <rect x="72" y="${88 - 0}" width="17" height="32" rx="6" fill="#c9915f" stroke="#9d6b3f" stroke-width="2.5"/><circle cx="84" cy="106" r="1.8" fill="#fff3c6"/>
    <rect x="${x0 + 10}" y="${top + 34}" width="22" height="22" rx="5" fill="#cfe9f5" stroke="${wedge}" stroke-width="3"/><path d="M${x0 + 21} ${top + 34}v22M${x0 + 10} ${top + 45}h22" stroke="${wedge}" stroke-width="2.4"/>
    <rect x="${x0 + w - 32}" y="${top + 34}" width="22" height="22" rx="5" fill="#cfe9f5" stroke="${wedge}" stroke-width="3"/><path d="M${x0 + w - 21} ${top + 34}v22M${x0 + w - 32} ${top + 45}h22" stroke="${wedge}" stroke-width="2.4"/>
    ${t >= 2 ? `<circle cx="80" cy="${top + 16}" r="7" fill="#cfe9f5" stroke="${wedge}" stroke-width="2.6"/>` : ''}
    ${t >= 4 ? `<path d="M80 ${top - 40} v-16" stroke="#9d6b3f" stroke-width="2.5"/><path d="M80 ${top - 56} l17 5 -17 6z" fill="${theme.color.danger}" stroke="${theme.color.dangerEdge}" stroke-width="2" stroke-linejoin="round"/>` : ''}
    <g fill="#f4a3b8"><circle cx="${x0 + 14}" cy="118" r="3.4"/><circle cx="${x0 + 22}" cy="116" r="3.4" fill="#ffe08a"/><circle cx="${x0 + w - 16}" cy="118" r="3.4" fill="#ffe08a"/><circle cx="${x0 + w - 24}" cy="116" r="3.4"/></g>
  </svg>`;
}

const AWN = ['#7fb4e6', '#ee8f7a', '#f0c15a', '#9fd08a', '#74c4b4', '#f2a6c4'];
export function shopArt(i: number, level = 1, size = 70) {
  const a = AWN[i % AWN.length], ad = shade(a, 0.8), t = tierOf(level);
  return `<svg width="${size}" height="${size * 0.9}" viewBox="0 0 100 90" aria-hidden="true">
    <ellipse cx="50" cy="82" rx="38" ry="6" fill="#5e7a3a" opacity=".2"/>
    <rect x="14" y="30" width="72" height="50" rx="7" fill="#fff6e3" stroke="#e3d2ad" stroke-width="3"/>
    <path d="M8 34 h84 l-5 -17 H13z" fill="${a}" stroke="${ad}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 17 l-3 17 M50 17 v17 M70 17 l3 17" stroke="#fff" stroke-width="5" opacity=".75"/>
    <path d="M8 34c5 8 14 8 14 0 0 8 14 8 14 0 0 8 14 8 14 0 0 8 14 8 14 0 0 8 14 8 14 0" fill="${a}" stroke="${ad}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="22" y="48" width="24" height="18" rx="4" fill="#cfe9f5" stroke="#e3d2ad" stroke-width="2.6"/>
    <rect x="58" y="52" width="16" height="28" rx="5" fill="#c9915f" stroke="#9d6b3f" stroke-width="2.4"/>
    ${t >= 1 ? `<circle cx="14" cy="50" r="4" fill="${theme.color.gold}" stroke="${theme.color.goldEdge}" stroke-width="2"/><circle cx="86" cy="50" r="4" fill="${theme.color.gold}" stroke="${theme.color.goldEdge}" stroke-width="2"/>` : ''}
  </svg>`;
}

export function avatar(name: string, size = 34) {
  const col = roofFor(name || '?');
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${col};font-size:${Math.round(size * 0.5)}px" aria-hidden="true">${(name || '?').slice(0, 1)}</span>`;
}
