export default function Locations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.onInit(() => setup.addlocation('deadwood_reblooms_forest_lake_manor').parent('lake').location().outside().build());
  maplebirch.tool.macro.before('lakereturnjourney', function () {
    if (maplebirch.passage.title === 'Lake Shore') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-lakeside-path>>');
  });
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-farm-sluice-link', passage: 'Farmland' });
  maplebirch.tool.onInit(() => {
    const fish = setup.fishing.lootTables.fish;
    Object.defineProperty(fish.tench.locations, 'fishingDeadwoodSluice', {
      enumerable: true,
      configurable: true,
      get: () => (Time.season === 'spring' || Time.season === 'summer' ? 0.9 : 0.45)
    });
    Object.assign(fish.baitfish.locations, { fishingDeadwoodSluice: 0.65 });
    setup.props.caught_tench = { folder: 'fish', armPosition: 'clutch' };
  });
  maplebirch.tool.patch.location.configure('deadwood_reblooms_forest_lake_manor', {
    customMapping: () => 'deadwood_reblooms_home_lakeside'
  });
  for (const property of maplebirch.get('Finance')!.realEstate.properties) {
    if (property.location) continue;
    maplebirch.tool.patch.location.configure(
      `deadwood_reblooms_home_${property.id}`,
      {
        folder: `property-${property.id}`,
        base: ['sluice', 'lakeside'].includes(property.id)
          ? {
              default: { condition: () => !Weather.isSnow, image: 'base.png' },
              snow: { condition: () => Weather.isSnow, image: 'snow.png' }
            }
          : {
              default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
              snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
              night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
              snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
            },
        emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#fbff86dd', size: 4, intensity: 0.8 },
        weather: {
          fogDistributionCurve: 1,
          rainSplashEnabled: property.id !== 'penthouse',
          fogEnabled: property.id !== 'penthouse',
          groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
        }
      },
      { overwrite: true }
    );
  }
}
