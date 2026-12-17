import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import Rainbow from '@/module/CelestialAnomalies/Rainbow';

export default function (maplebirch: MaplebirchCore): void {
  const sky = maplebirch.get('CelestialAnomalies')!;
  maplebirch.tool.addTo('Options', 'deadwood-reblooms-celestial-options');
  maplebirch.tool.onInit(() => {
    Object.defineProperties(Weather, {
      solarEclipse: { configurable: true, get: () => sky.eclipse.active },
      meteorShower: { configurable: true, get: () => sky.meteor.active },
      rainbow: { configurable: true, get: () => Rainbow.active },
      aurora: { configurable: true, get: () => sky.aurora.active }
    });
    Rainbow.init();
    for (const weather of ['clear', 'lightClouds', 'heavyClouds', 'lightPrecipitation', 'heavyPrecipitation', 'storm', 'thunderstorm']) {
      const description = setup.WeatherDescriptions.type[weather];
      description.solarEclipse = () => maplebirch.t(`deadwood-reblooms:SolarEclipse:${weather}:${Weather.precipitation}:${sky.eclipse.stageIndex}`);
      description.meteorShower = () => maplebirch.t(`deadwood-reblooms:MeteorShower:${weather}:${Weather.precipitation}:${sky.meteor.stageIndex}`);
      if (['clear', 'lightClouds', 'heavyClouds', 'lightPrecipitation'].includes(weather)) {
        description.rainbow = () => maplebirch.t(`deadwood-reblooms:Rainbow:${weather}:${Weather.precipitation}`);
      }
      if (weather === 'clear' || weather === 'lightClouds') description.aurora = () => maplebirch.t(`deadwood-reblooms:Aurora:${weather}`);
    }
  });
}
