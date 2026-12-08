import Hands from './Equipment/Hands';
import TempleWeapons from './Equipment/TempleWeapons';
import Phone from './Equipment/Phone';

export default function Equipment(maplebirch: typeof window.maplebirch): void {
  // 装备停用后，原版仍会处理已保存的随身衣物和背包。
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Clothing': [
        {
          src: 'Object.keys($carried).forEach(slot => {',
          applyafter: '\n\t\tif (slot === "handheld_left" && !setup.clothes[slot]?.[0]) return;',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Wardrobe Repair Crate Result': [{ src: '"inherited_attributes",', applyafter: '\n\t"deadwood_reblooms_contents",', expected: 1 }]
    }
  });
  maplebirch.tool.wrap(
    'wearoutfit',
    function (next) {
      const selected = V.wear_outfit;
      const outfit = selected === 'none' || selected === 'clotheson' ? undefined : V.outfit?.[selected];
      if (!outfit) return next();

      const missing = Object.entries(outfit).filter(([slot, name]) => {
        const catalogue = setup.clothes[slot];
        if (typeof name !== 'string' || !Array.isArray(catalogue) || ['naked', 'towel top', 'towel skirt', 'large towel'].includes(name)) return false;
        if (slot === 'under_lower' && name.includes('strap-on')) return false;
        return !catalogue.some((item: { name: string }) => item.name === name);
      });
      if (!missing.length) return next();

      // 原版会跳过未指定的槽位。穿搭完成后保留缺失衣物的记录，方便玩家恢复其模组。
      for (const [slot] of missing) delete outfit[slot];
      try {
        const result = next();
        const note = document.createElement('span');
        note.className = 'blue';
        note.textContent = lanSwitch('Some pieces from this outfit are unavailable.', '这套搭配里有几件衣物目前不可用。');
        this.output.append(note, document.createElement('br'));
        return result;
      } finally {
        for (const [slot, name] of missing) outfit[slot] = name;
      }
    },
    'storyinit'
  );
  if (!maplebirch.get('Equipment')) return;

  Hands(maplebirch);
  TempleWeapons(maplebirch);
  Phone(maplebirch);
  maplebirch.tool.addTo('Footer', 'deadwood-reblooms-carry');
  maplebirch.tool.defineS('deadwood-reblooms-carry-refresh', refresh);
  maplebirch.tool.wrap('updatewardrobe', function (next) {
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
    if (phone && maplebirch.get('Equipment')!.phone.ready) content.querySelector('.deadwood-reblooms-handset')?.replaceWith(phone);
    carry.replaceWith(content);
  }
}
