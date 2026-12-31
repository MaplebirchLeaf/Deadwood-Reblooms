export default function Carry(core: typeof maplebirch): void {
  const { tool } = core;
  tool.addTo('Footer', 'deadwood-reblooms-carry');
  tool.defineS('deadwood-reblooms-carry', panel);
  tool.defineS('deadwood-reblooms-carry-refresh', refresh);
  const { hands, carry } = core.get('Equipment')!;
  core.once(':storyready', () => {
    for (const item of setup.clothes.handheld) {
      if (item.name === 'hiking backpack') item.shop.pushUnique('clothing', 'baitShop');
      if (item.name === 'tactical backpack' && core.get('StreetLife')) item.shop.pushUnique('deadwood-reblooms-street');
    }
  });
  tool.macro.before('updateclotheslist', hands.refresh, ':storyinit');
  tool.macro.wrap(
    'shoptraits',
    function (next) {
      const bag = this.args[0];
      // 主手的 includes 会查询副手能力，详情只展示当前这件物品的标签。
      if (bag === V.worn.handheld) this.args[0] = { ...bag, type: [...bag.type] };
      const result = next();
      if (!this.args[0].type.includes('bookbag')) return result;
      const capacity = carry.size(bag);
      const line = document.createElement('div');
      line.className = 'teal';
      line.textContent = lanSwitch(`Capacity: ${capacity} slots`, `容量：${capacity} 格`);
      if (bag.name === 'hiking backpack')
        line.textContent += lanSwitch(' · Spare room raises the minimum yield when foraging in the forest or on the moor.', ' · 包里有空位时，在森林和荒原采集能提高最低收获量。');
      if (bag.name === 'tactical backpack' && core.get('StreetLife'))
        line.textContent += lanSwitch(' · In a fight, use a free hand to draw a weapon from the first slot.', ' · 战斗时可用空手取出第一格的武器。');
      this.output.append(line);
      return result;
    },
    ':storyinit'
  );
  for (const widget of ['wardrobeRedrawAll', 'updateclotheslist']) tool.macro.after(widget, refresh, ':storyinit');

  function panel(): DocumentFragment {
    const content = wikifier('deadwood-reblooms-carry-panel');
    content.querySelector('#deadwood-reblooms-carry')?.addEventListener('click', event => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('button[data-carry]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const { carry, carrySlot } = button.dataset;
      if (carry !== 'pocket' && carry !== 'bag') return;
      wikifier('deadwood-reblooms-carry-pick', JSON.stringify(carry), Number(carrySlot));
    });
    return content;
  }

  function refresh(): void {
    const previous = document.getElementById('deadwood-reblooms-carry');
    if (!previous) return;
    const content = panel();
    const bag = content.querySelector<HTMLDetailsElement>('details.deadwood-reblooms-backpack');
    const phone = content.querySelector<HTMLDetailsElement>('details.deadwood-reblooms-handset');
    const bagWasOpen = !!previous.querySelector('details.deadwood-reblooms-backpack[open]');
    const phoneWasOpen = !!previous.querySelector('details.deadwood-reblooms-handset[open]');
    previous.replaceWith(content);
    if (bag && bagWasOpen) bag.open = true;
    if (phone && phoneWasOpen) phone.open = true;
  }
}
