export default function ForestLake(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    locationPassage: {
      'Lake Shore': [
        {
          src: '<<lakereturnjourney>>',
          applybefore: '<<deadwood-reblooms-history-project-lake-option>>\n\t<<include "Deadwood Reblooms Forest Lake Manor Path">>\n\t',
          expected: 1
        }
      ]
    }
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
