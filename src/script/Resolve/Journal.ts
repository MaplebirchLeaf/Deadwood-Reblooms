import type Food from '@/module/Resolve/Food';

export default function Journal(core: typeof maplebirch, food: Food): void {
  const { tool } = core;
  // 只标记原版产品格，不从图标文件名反推食物。不同食谱可能共用同一张图。
  tool.macro.after('foodstufficon', function () {
    if (!this.contextHas(context => context.name === 'journalInventory')) return;
    const key = this.args[0];
    if (!food.portable(key)) return;
    const mark = document.createElement('template');
    mark.dataset.food = key;
    this.output.append(mark);
  });
  tool.macro.after('journalInventory', function () {
    for (const mark of this.output.querySelectorAll<HTMLTemplateElement>('.item > template[data-food]')) {
      const tile = mark.parentElement!;
      const key = mark.dataset.food!;
      mark.remove();
      tile.classList.add('deadwood-reblooms-food');
      tile.dataset.food = key;
      tile.setAttribute('aria-label', setup.foodstuff[key].singular + ' × ' + V.foodstuff[key].amount);
      tile.setAttribute('aria-expanded', 'false');
      $(tile).ariaClick({ role: 'button' }, () => select(tile, key));
    }
  });

  function select(tile: HTMLElement, key: string): void {
    const grid = tile.parentElement!;
    const selected = grid.querySelector('.item[aria-expanded="true"]');
    selected?.setAttribute('aria-expanded', 'false');
    grid.querySelector('.deadwood-reblooms-serving')?.remove();
    if (selected === tile) return;
    tile.setAttribute('aria-expanded', 'true');
    const details = document.createElement('div');
    details.className = 'itemInventory itemDetails deadwood-reblooms-serving';
    new core.SugarCube.Wikifier(details, `<<deadwood-reblooms-serving ${JSON.stringify(key)}>>`);
    let last: Element = tile;
    while (last.nextElementSibling instanceof HTMLElement && last.nextElementSibling.offsetTop === tile.offsetTop) last = last.nextElementSibling;
    last.after(details);
  }
}
