export default function Carry(core: typeof maplebirch): void {
  const { tool } = core;
  tool.addTo('Footer', 'deadwood-reblooms-carry');
  tool.defineS('deadwood-reblooms-carry', panel);
  tool.defineS('deadwood-reblooms-carry-refresh', refresh);
  tool.macro.before('updateclotheslist', core.get('Equipment')!.hands.refresh, ':storyinit');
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
    const bag = content.querySelector('details');
    if (bag && previous.querySelector('details[open]')) bag.open = true;
    previous.replaceWith(content);
  }
}
