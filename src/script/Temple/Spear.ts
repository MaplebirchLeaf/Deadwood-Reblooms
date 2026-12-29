export default function Spear(core: typeof maplebirch): void {
  const { spear } = core.get('Temple')!.virgo;
  // 让原版决定丢的是哪只手里的哪件物品。寄存、暂放和正常归还不触发补领。
  core.tool.macro.wrap(
    'generalRuined',
    function (next) {
      const [slot] = this.args;
      if ((slot !== 'handheld' && slot !== 'handheld_left') || V.replayScene || V.statFreeze || V.frozenValues) return next();
      const item = [V.worn[slot], V.carried[slot]].find(piece => piece?.name === 'spear of Virgo');
      const result = next();
      if (item && item !== V.worn[slot] && item !== V.carried[slot] && spear.missing) {
        item.integrity = Math.max(1, item.integrity);
        item.slot = 'handheld';
        item.holdPosition = setup.clothes.handheld[item.index].holdPosition;
        window.selectWardrobe('wardrobe', 'return').handheld.push(item);
      }
      return result;
    },
    ':storyinit'
  );
  core.dynamic.State.add('gate', 'deadwood-reblooms-island-spear', {
    extra: { passage: ['Sea Beach', 'Island Return Voyage'] },
    cond: () => V.spear_vessel === 'held' && ['Islander End Swim', 'Islander Enforce', 'Islander Return Held'].includes(V.passagePrev) && !V.replayScene && !V.statFreeze,
    action: () => spear.take()
  });
  core.dynamic.State.add('gate', 'deadwood-reblooms-return-spear', {
    extra: { passage: ['Temple Spear'] },
    cond: () => V.spear_vessel === 'held' && !V.replayScene && !V.statFreeze,
    action: () => spear.return()
  });
}
