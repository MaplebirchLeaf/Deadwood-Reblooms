// ./src/scripts/CelestialAnomalies.ts

import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

type WeatherType = 'clear' | 'lightClouds' | 'heavyClouds' | 'lightPrecipitation' | 'heavyPrecipitation' | 'storm' | 'thunderstorm';
type Variant = 'default' | 'rain' | 'snow';
const weatherTypes: WeatherType[] = ['clear', 'lightClouds', 'heavyClouds', 'lightPrecipitation', 'heavyPrecipitation', 'storm', 'thunderstorm'];

class SolarEclipse {
  public static variant(weather: WeatherType): Variant {
    if (weather !== 'lightPrecipitation' && weather !== 'heavyPrecipitation') return 'default';
    if (Weather.precipitation === 'rain') return 'rain';
    if (Weather.precipitation === 'snow') return 'snow';
    return 'default';
  }

  public static text(weather: WeatherType): string {
    const index = maplebirch.get('CelestialAnomalies')?.SolarEclipseStageIndex ?? 0;
    return maplebirch.t(`deadwood-reblooms:SolarEclipse:${weather === 'storm' ? 'thunderstorm' : weather}:${SolarEclipse.variant(weather)}:${index}`);
  }

  public static descriptions(): void {
    weatherTypes.forEach(weather => {
      const target = setup.WeatherDescriptions.type[weather];
      if (!target) return;
      target.solarEclipse = (): string => SolarEclipse.text(weather);
      target.meteorShower = (): string => maplebirch.t(`deadwood-reblooms:MeteorShower:${weather}`);
    });
  }

  public static patch(): void {
    Object.defineProperties(Weather, {
      solarEclipse: {
        configurable: true,
        get(): boolean {
          return maplebirch.get('CelestialAnomalies')?.SolarEclipseActive ?? false;
        }
      },

      meteorShower: {
        configurable: true,
        get(): boolean {
          return maplebirch.get('CelestialAnomalies')?.MeteorShowerActive ?? false;
        }
      },

      skyState: {
        configurable: true,
        get(this: any): string {
          if (Weather.solarEclipse) return 'solarEclipse';
          if (Weather.meteorShower) return 'meteorShower';
          if (Weather.bloodMoon) return 'bloodMoon';
          return this.dayState;
        }
      }
    });
  }
}

export default function (maplebirch: MaplebirchCore) {
  maplebirch.tool.addTo('Options', 'deadwood-reblooms-celestial-options');
  maplebirch.tool.addTo('Statistics', 'deadwood-reblooms-celestial-calendar');
  maplebirch.tool.onInit(() => {
    SolarEclipse.patch();
    SolarEclipse.descriptions();
  });
}
