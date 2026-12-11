// 보유 아이템 창: 위 HUD의 골드·토큰을 누르면 열린다.
// 항목을 늘리려면 아래 render() 의 목록에 한 줄만 추가하면 된다.
import { state } from '../../state';
import { TXT } from '../../strings';
import { icon, type IconName } from '../icons';
import { fmt } from '../dom';
import { openSheet } from '../sheet';

const row = (ic: IconName, tone: string, name: string, value: string, note = '') => `
  <li class="inv-row">
    <span class="inv-ic" style="--tone:${tone}">${icon(ic, 30)}</span>
    <span class="inv-name">${name}${note ? `<small>${note}</small>` : ''}</span>
    <b class="d num inv-val">${value}</b>
  </li>`;

export function openInventory() {
  openSheet({
    title: '보유 아이템',
    render: () => `
      <h3 class="inv-h d">${TXT.currency}</h3>
      <ul class="inv-list">
        ${row('gem', 'var(--c-token)', TXT.token, `${fmt(state.tokens)}${TXT.unit}`)}
        ${row('coin', 'var(--c-gold)', TXT.gold, fmt(state.gold))}
      </ul>
      <h3 class="inv-h d">${TXT.items}</h3>
      <ul class="inv-list">
        ${row('scroll', 'var(--c-contract)', TXT.contract, `${fmt(state.contracts)}${TXT.unit}`, TXT.contractHelp)}
        ${row('bomb', '#d9d4dc', TXT.bomb, `${fmt(state.bombs)}${TXT.unit}`)}
      </ul>`,
  });
}
