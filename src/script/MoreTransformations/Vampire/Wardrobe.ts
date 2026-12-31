export default function Wardrobe(core: typeof maplebirch): void {
  const { moor } = core.get('MoreTransformations')!.vampire;
  if (core.get('NPCSidebarPortrait')) {
    const coats = { Robin: 'robin-puffer', Sydney: 'sydney-coat', Kylar: 'kylar-hoodie' };
    const walks = ['Deadwood Reblooms Vampire Walk', 'Deadwood Reblooms Vampire Hunt', 'Deadwood Reblooms Vampire Quarry'];
    core.once(':storyready', () => {
      for (const [name, coat] of Object.entries(coats))
        core.npc.Clothes.wardrobe.wear(name, '*', 'deadwood-reblooms:' + coat, {
          temporary: true,
          when: () => (Time.season === 'winter' || Weather.temperature < 10) && walks.includes(core.passage.title)
        });
    });
  }
  // 衣柜列表和双手都把当前那件物品传给耐久栏。
  core.tool.macro.after(
    'wardrobeintegrity',
    function () {
      const [item, slot] = this.args;
      if (slot !== 'handheld' && slot !== 'handheld_left') return;
      const mark = moor.mark(item);
      if (!mark) return;
      const label = document.createElement('span');
      label.className = item.deadwood_reblooms_blessed ? 'wardrobeStat silver' : 'wardrobeStat gold';
      label.textContent = mark;
      this.output.append(label);
    },
    ':storyinit'
  );
}
