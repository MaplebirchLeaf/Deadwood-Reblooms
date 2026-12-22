import profiles from '@/module/MoreLoveInterestsAndNPCAvatars/Profiles';

export default function Portraits(core: typeof maplebirch): void {
  const dark = (tone = 0) => tone >= 70 && tone <= 100;
  profiles.Adrian = { folder: 'adrian', stateResolver: npc => (dark(npc.skincolour) ? 'dark' : 'default') };
  profiles.Marlow = { folder: 'marlow', stateResolver: npc => (dark(npc.skincolour) ? 'dark-' : '') + (V.Finance.casino.work_scenario === null ? 'default' : 'working') };
  core.tool.onInit(() => {
    // 原版社交页直接设置 img.src，先解析图包路径，避免打开时请求不存在的本地文件。
    for (const name of ['Adrian', 'Marlow']) {
      const stat = core.npc.data.get(name)!.Config.rage as { activeIcon: string; inactiveIcon: string };
      for (const key of ['activeIcon', 'inactiveIcon'] as const) {
        Promise.resolve(loadImage(stat[key])).then(src => {
          if (typeof src === 'string') stat[key] = src;
        });
      }
    }
    if (!core.get('NPCSidebarPortrait')) return;
    const { wardrobe } = core.npc.Clothes;
    for (const name of ['Adrian', 'Marlow']) {
      wardrobe.base(name, clothes => wardrobe.put(clothes, C.npc[name].pronoun === 'm' ? 'deadwood-reblooms:male-underwear' : 'deadwood-reblooms:female-underwear'));
    }
    wardrobe.wear('Marlow', '*', 'deadwood-reblooms:dealer-uniform');
    wardrobe.wear('Adrian', '*', 'deadwood-reblooms:adrian-trousers', { when: () => C.npc.Adrian.pronoun === 'm' });
    wardrobe.wear('Adrian', '*', 'deadwood-reblooms:adrian-skirt', { when: () => C.npc.Adrian.pronoun !== 'm' });
    wardrobe.wear('Adrian', '*', 'deadwood-reblooms:adrian-casual', {
      temporary: true,
      when: () => V.location === 'adrian_home' || V.location === 'deadwood_reblooms_home' || (Time.isWeekEnd() && core.passage.title === 'Deadwood Reblooms Adrian')
    });
  });
}
