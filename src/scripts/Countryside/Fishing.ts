const sluice = 'fishingDeadwoodSluice';

export default function Fishing(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.onInit(() => {
    const fish = setup.fishing?.lootTables.fish;
    if (!fish?.tench) return;
    // 原版偏好季节影响尺寸，这里的权重让暖季的丁鱥也更容易咬钩。
    for (const [location, weight] of [
      ['fishingMoor', 0.24],
      [sluice, 0.45]
    ] as const) {
      Object.defineProperty(fish.tench.locations, location, {
        enumerable: true,
        configurable: true,
        get: () => (Time.season === 'spring' || Time.season === 'summer' ? weight * 2 : weight)
      });
    }
    Object.assign(fish.baitfish.locations, { [sluice]: 0.65 });
    setup.props.caught_tench = { folder: 'fish', armPosition: 'clutch' };

    const locationName = window.fishingLocationDisplayName;
    window.fishingLocationDisplayName = location => (location === sluice ? (maplebirch.Language === 'CN' ? '旧闸口' : 'Old Sluice') : locationName(location));
  });

  if (maplebirch.get('Countryside')) maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-farm-sluice-link', passage: 'Farmland' });
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        {
          srcmatch: /<<set _fishingLocations to \[[^\r\n]+["']fishingMoor["']\]>>/,
          applyafter: `<<if maplebirch.get('Countryside') or $fishing.locationsFound.includes('${sluice}')>><<run _fishingLocations.push('${sluice}')>><</if>>`,
          expected: 1
        },
        {
          srcmatch: /<<elseif _location is ["']fishingMoor["']>>/,
          applybefore: `<<elseif _location is '${sluice}'>><<icon 'farm-sluice.png'>>`,
          expected: 1
        }
      ]
    }
  });
}
