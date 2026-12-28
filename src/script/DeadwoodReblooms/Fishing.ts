export const sluice = 'fishingDeadwoodSluice';

export default function Fishing(core: typeof maplebirch): void {
  const sea = core.get('Transport')?.sea;
  const spots: Record<string, { name: [string, string]; icon: string }> = {};
  if (core.get('Countryside')) spots[sluice] = { name: ['Old Sluice', '旧闸口'], icon: 'farm-sluice.png' };
  if (sea) {
    spots.fishingDeadwoodOffshore = { name: ['Inshore', '近海'], icon: 'transport/cabin-launch.png' };
    spots.fishingDeadwoodBanks = { name: ['Offshore banks', '外海渔场'], icon: 'transport/fishing-cutter.png' };
  }
  const keys = Object.keys(spots);
  if (!keys.length) return;

  core.tool.onInit(() => {
    const pool = setup.fishing.lootTables.fish;
    for (const [spot, weights] of Object.entries(sea?.config.fishing ?? {})) {
      for (const [key, weight] of Object.entries(weights)) {
        if (pool[key]) Object.assign(pool[key].locations, { [spot]: weight });
      }
    }
    const name = window.fishingLocationDisplayName;
    window.fishingLocationDisplayName = location => (spots[location] ? lanSwitch(...spots[location].name) : name(location));
    const discover = window.debugDiscoverAllFishing;
    window.debugDiscoverAllFishing = () => {
      discover();
      V.fishing.locationsFound.pushUnique(...keys);
      for (const [key, fish] of Object.entries(pool)) {
        for (const spot of keys) {
          if (Object.hasOwn(fish.locations, spot)) V.fishing.record[key].foundIn.pushUnique(spot);
        }
      }
    };
  });

  core.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        { src: '<<set _fishKeys to Object.keys(setup.fishing.lootTables.fish)>>', applybefore: `<<run _fishingLocations.pushUnique('${keys.join("', '")}')>>`, expected: 1 },
        { src: '<<elseif _location is "fishingMoor">>', applybefore: keys.map(key => `<<elseif _location is '${key}'>><<icon '${spots[key].icon}'>>`).join(''), expected: 1 }
      ]
    }
  });
}
