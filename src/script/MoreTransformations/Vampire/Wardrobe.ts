export default function Wardrobe(core: typeof maplebirch): void {
  const { moor } = core.get('MoreTransformations')!.vampire;
  // 衣柜列表和双手都把当前那件物品传给耐久栏。
  core.tool.macro.after(
    'wardrobeintegrity',
    function () {
      const [item, slot] = this.args;
      if (slot !== 'handheld') return;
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
