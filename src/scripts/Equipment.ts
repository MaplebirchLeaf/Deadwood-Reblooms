import { wrap } from '../compat/Framework';
import Hands from './Equipment/Hands';
import TempleWeapons from './Equipment/TempleWeapons';
import Phone from './Equipment/Phone';

export default function Equipment(maplebirch: typeof window.maplebirch): void {
  // 维修会重建衣物对象。包内物品须跟随维修结果，包括停用装备模块时。
  maplebirch.tool.inject({
    locationPassage: {
      'Wardrobe Repair Crate Result': [{ src: '"inherited_attributes",', applyafter: '\n\t"deadwood_reblooms_contents",', expected: 1 }]
    }
  });
  if (!maplebirch.get('Equipment')) return;

  Hands(maplebirch);
  TempleWeapons(maplebirch);
  Phone(maplebirch);
  maplebirch.tool.addTo('Footer', 'deadwood-reblooms-carry');
  maplebirch.tool.defineS('deadwood-reblooms-carry-refresh', refresh);
  wrap(maplebirch, 'updatewardrobe', function (next) {
    const result = next();
    refresh();
    return result;
  });

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('#deadwood-reblooms-carry button[data-carry]');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const { carry, carrySlot, carryHand } = button.dataset;
    if (carry !== 'pocket' && carry !== 'bag') return;
    const args = [JSON.stringify(carry), Number(carrySlot)];
    if (carryHand === 'handheld' || carryHand === 'handheld_left') args.push(JSON.stringify(carryHand));
    wikifier('deadwood-reblooms-carry-pick', ...args);
  });

  function refresh(): void {
    const carry = document.getElementById('deadwood-reblooms-carry');
    if (!carry) return;

    const content = wikifier('deadwood-reblooms-carry');
    const bag = content.querySelector<HTMLDetailsElement>('.deadwood-reblooms-backpack');
    if (bag && carry.querySelector('.deadwood-reblooms-backpack[open]')) bag.open = true;
    const phone = carry.querySelector('.deadwood-reblooms-handset[open]');
    if (phone && maplebirch.get('Equipment')?.phone.ready) content.querySelector('.deadwood-reblooms-handset')?.replaceWith(phone);
    carry.replaceWith(content);
  }
}
