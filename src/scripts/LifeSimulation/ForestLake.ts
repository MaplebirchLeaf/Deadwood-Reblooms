export default function ForestLake(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.wrap('lakereturnjourney', function (next) {
    if (maplebirch.passage.title === 'Lake Shore') {
      new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-history-project-lake-option>><<include "Deadwood Reblooms Forest Lake Manor Path">>');
    }
    return next();
  });
  maplebirch.tool.wrap('museumtalk', function (next) {
    const result = next();
    if (maplebirch.passage.title === 'Museum') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-lake-museum-link>>');
    return result;
  });
  maplebirch.tool.onInit(() => setup.addlocation('deadwood_forest_lake_manor').parent('lake').location().outside().build());
  maplebirch.tool.patch.location.configure('deadwood_forest_lake_manor', {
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
