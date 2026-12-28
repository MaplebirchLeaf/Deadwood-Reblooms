import { base, outdoors } from '@/script/DeadwoodReblooms/Locations';

export default function Locations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.onInit(() => setup.addlocation('deadwood_reblooms_forest_lake_manor').parent('lake').location().outside().build());
  maplebirch.tool.macro.before('lakereturnjourney', function () {
    if (maplebirch.passage.title === 'Lake Shore') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-lakeside-path>>');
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
          : base,
        emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#fbff86dd', size: 4, intensity: 0.8 },
        weather: property.id === 'penthouse' ? { ...outdoors, rainSplashEnabled: false, fogEnabled: false } : outdoors
      },
      { overwrite: true }
    );
  }
}
