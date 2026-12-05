import sea from '../../assets/transport/sea.json';
import { seaFishing } from '../../modules/Transport/Sea';

const sluice = 'fishingDeadwoodSluice';
const offshore = seaFishing.location;

export default function Fishing(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.onInit(() => {
    const fish = setup.fishing?.lootTables.fish;
    if (!fish) return;
    // 原版偏好季节影响尺寸，这里的权重让暖季的丁鱥也更容易咬钩。
    if (fish.tench) {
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
    }

    for (const key of ['sardine', 'gurnard']) setup.props['caught_' + key] = { folder: 'fish', armPosition: 'clutch' };
    if (maplebirch.get('Transport')) {
      // 船上与岸边各记钓点，沿用原版鱼种权重与中鱼判定。
      for (const [key, weight] of Object.entries(sea.fishing)) {
        if (fish[key]) Object.assign(fish[key].locations, { [offshore]: weight });
      }
    }

    const locationName = window.fishingLocationDisplayName;
    window.fishingLocationDisplayName = location => {
      if (location === sluice) return lanSwitch('Old Sluice', '旧闸口');
      if (location === offshore) return lanSwitch('Offshore', '近海');
      return locationName(location);
    };
  });

  if (maplebirch.get('Countryside')) maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-farm-sluice-link', passage: 'Farmland' });
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        {
          srcmatch: /<<set _fishingLocations to \[[^\r\n]+["']fishingMoor["']\]>>/,
          applyafter:
            `<<if maplebirch.get('Countryside') or $fishing.locationsFound.includes('${sluice}')>><<run _fishingLocations.push('${sluice}')>><</if>>` +
            `<<if maplebirch.get('Transport') or $fishing.locationsFound.includes('${offshore}')>><<run _fishingLocations.push('${offshore}')>><</if>>`,
          expected: 1
        },
        {
          srcmatch: /<<elseif _location is ["']fishingMoor["']>>/,
          applybefore: `<<elseif _location is '${sluice}'>><<icon 'farm-sluice.png'>><<elseif _location is '${offshore}'>><<icon 'transport/cabin-launch.png'>>`,
          expected: 1
        }
      ],
      'Widgets Fishing Minigame': [
        {
          srcmatch: /<<elseif \$bus is ["']fishingPier["']>>(?=\s*<<set _groundImg to ["']base-pier\.png["']>>)/,
          to: `<<elseif $bus is 'fishingPier' or $bus is '${offshore}'>>`,
          expected: 1
        }
      ]
    }
  });
}
