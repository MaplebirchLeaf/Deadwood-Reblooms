import { isHand } from '@/module/Equipment/Hands';

export default function Wardrobe(core: typeof maplebirch): void {
  const { hands } = core.get('Equipment')!;
  const { macro } = core.tool;
  const render = (output: DocumentFragment | HTMLElement, text: string) => new core.SugarCube.Wikifier(output, text);
  const conflict = (output: DocumentFragment | HTMLElement) => render(output, '<span class="red"><<lanSwitch "You can’t hold both at once." "你没法同时拿着这两件东西。">></span><br>');

  macro.after(
    'cheats-characterStats',
    function () {
      for (const option of this.output.querySelectorAll('#listbox--slot option')) {
        if (option.textContent === 'handheld_left') option.textContent = lanSwitch('Off-hand item', '副手物品');
      }
    },
    ':storyinit'
  );

  // 副手是持物位置。放回衣柜后，两只手的物品都归入原版手持栏。
  macro.before(
    'onWardrobeOpen',
    () => {
      const groups = core.host.sugarcube.scope.wardrobeTabGroupList;
      for (const group of groups) {
        const index = group.findIndex(tab => tab.id === 'handheld_left');
        if (index !== -1) group.splice(index, 1);
      }
      if (V.lastWardrobeSlot === 'handheld_left') V.lastWardrobeSlot = 'handheld';
      hands.store();
    },
    ':storyinit'
  );
  for (const [name, widget] of [
    ['wardrobeEquipped', 'equipped'],
    ['wardrobeFixedRows', 'actions']
  ] as const) {
    macro.after(
      name,
      function () {
        if (this.args[0] !== 'handheld') return;
        if (widget === 'equipped') {
          const label = Array.from(this.output.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
          if (label) label.textContent = label.textContent!.replace(/Currently equipped:|已装备物品：/, lanSwitch('Main hand:', '主手：'));
        } else if (V.worn.handheld.index) {
          const takeOff = this.output.querySelector('.wardrobe-action a');
          if (takeOff) takeOff.textContent = V.worn.handheld_left.index ? lanSwitch('Take off (main hand)', '脱下（主手）') : lanSwitch('Take off', '脱下');
        }
        render(this.output, `<<deadwood-reblooms-hands-${widget}>>`);
      },
      ':storyinit'
    );
  }
  macro.wrap(
    'wardrobeWearItem',
    function (next) {
      const [item] = this.args;
      if (!isHand(item.slot)) return next();
      if (!hands.prepare(item, item.slot, true)) return conflict(this.output);
      const result = next();
      hands.refresh();
      return result;
    },
    ':storyinit'
  );
  macro.wrap(
    'wearoutfit',
    function (next) {
      const set = V.outfit[V.wear_outfit];
      if (!set?.handheld_left) return next();
      const { handheld, handheld_left } = V.worn;
      if ((handheld.index && handheld.name === set.handheld_left) || (handheld_left.index && handheld_left.name === set.handheld)) hands.swap();
      return hands.select(set.handheld_left, next);
    },
    ':storyinit'
  );
  macro.after(
    'shopBuyItemStatus',
    () => {
      if (V.shopItemSlot === 'handheld' && T.temp_choice && !hands.prepare(T.temp_choice, 'handheld')) T.wearingBlocked = true;
    },
    ':storyinit'
  );
  for (const name of ['generalWear', 'equipClothesItemFromDefault', 'generalWearFromWardrobe', 'generalUndress', 'generalStrip']) {
    macro.wrap(
      name,
      function (next) {
        const [first, second] = this.args;
        const slot = name === 'generalUndress' ? second : first;
        if (!isHand(slot)) return next();
        let item;
        if (name === 'generalWear' || name === 'equipClothesItemFromDefault') {
          item = typeof second === 'string' ? setup.clothes[slot].find((piece: { name: string }) => piece.name === second) : setup.clothes[slot][second];
        } else if (name === 'generalWearFromWardrobe') item = window.selectWardrobe()[slot][second];
        if (item && !hands.prepare(item, slot)) return conflict(this.output);
        const stow = slot === 'handheld_left' && name === 'generalUndress' && (first === 'wardrobe' || V.wardrobes[first]);
        const start = stow ? window.selectWardrobe().handheld_left.length : 0;
        const result = next();
        if (stow) hands.store(start);
        hands.refresh();
        return result;
      },
      ':storyinit'
    );
  }

  const arg = (value: unknown) => (value === undefined ? 'undefined' : JSON.stringify(value));
  for (const [name, action] of [
    ['handheldstrip', () => '<<generalStrip "handheld_left">>'],
    ['handheldon', () => '<<generalOn "handheld_left">>'],
    ['handheldundress', ([place]: unknown[]) => `<<generalUndress ${arg(place)} "handheld_left">>`],
    ['storeonhandheld', ([place, mode]: unknown[]) => `<<generalStoreon ${arg(place)} "handheld_left" ${arg(mode)}>>`],
    ['ruined', () => (V.worn.handheld_left.index || V.carried.handheld_left.index ? '<<generalRuined "handheld_left">>' : '')]
  ] as const) {
    macro.after(
      name,
      function () {
        // 单独放下指定物品时，只取走原版链接点名的那一件。
        const [place] = this.args;
        if (name === 'handheldundress' && (place === 'lockers' || place === 'lockers2' || place === T.temp_strip)) return;
        if (V.passage === 'Bird Tower' && (name === 'handheldstrip' || name === 'handheldon')) return;
        render(this.output, action(this.args));
      },
      ':storyinit'
    );
  }
}
