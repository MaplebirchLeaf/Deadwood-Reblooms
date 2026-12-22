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
    folder: 'property-lakeside',
    base: {
      day: { condition: () => !Weather.lightsOn && !Weather.isSnow, image: 'base.png' },
      snow: { condition: () => !Weather.lightsOn && Weather.isSnow, image: 'snow.png' },
      night: { condition: () => Weather.lightsOn && !Weather.isSnow, image: 'base-night.png' },
      snowNight: { condition: () => Weather.lightsOn && Weather.isSnow, image: 'snow-night.png' }
    },
    emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#ffd398', size: 2, intensity: 0.55 }
  });
}
