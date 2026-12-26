export default function Portraits(core: typeof maplebirch): void {
  core.tool.onInit(() => {
    const stat = core.npc.data.get('Tsukihan')!.Config.dom as { activeIcon: string; inactiveIcon: string };
    for (const key of ['activeIcon', 'inactiveIcon'] as const) {
      Promise.resolve(loadImage(stat[key])).then(src => {
        if (typeof src === 'string') stat[key] = src;
      });
    }

    if (!core.get('NPCSidebarPortrait')) return;
    const { wardrobe } = core.npc.Clothes;
    wardrobe.base('Tsukihan', (clothes, context) => {
      if (context.key !== 'deadwood-reblooms:towel') wardrobe.put(clothes, C.npc.Tsukihan.pronoun === 'm' ? 'deadwood-reblooms:male-underwear' : 'deadwood-reblooms:female-underwear');
    });
    wardrobe.wear('Tsukihan', '*', 'deadwood-reblooms:tsukihan-robe');
    wardrobe.wear('Tsukihan', '*', 'deadwood-reblooms:pyjamas', { temporary: true, when: () => Time.hour >= 22 || Time.hour < 7 });
    wardrobe.wear('Tsukihan', '*', 'deadwood-reblooms:towel', { temporary: true, when: () => core.npc.Schedule.get('Tsukihan').location === 'raven_shrine_bath' });
    wardrobe.wet('Tsukihan', 'wet', () => {
      const { rain_at, bathed_at } = V.MoreTransformations.shrine;
      return rain_at > bathed_at && core.npc.Schedule.get('Tsukihan').location !== 'raven_shrine_bath';
    });
  });
}
