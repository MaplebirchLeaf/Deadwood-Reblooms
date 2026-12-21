type SkyColors = {
  colorMin: { close: string; far: string };
  colorMed: { close: string; far: string };
  colorMax: { close: string; far: string };
};

export function skyColors(strength: number): SkyColors {
  const normal: SkyColors = {
    colorMin: { close: '#14145200', far: '#00001c00' },
    colorMed: { close: '#d47d12', far: '#6c6d94' },
    colorMax: { close: '#d4d7ff', far: '#4692d4' }
  };

  const eclipse: SkyColors = {
    colorMin: { close: '#2d1f0000', far: '#1a120000' },
    colorMed: { close: '#2d1f00', far: '#1a1200' },
    colorMax: { close: '#2d1f00', far: '#1a1200' }
  };

  return {
    colorMin: {
      close: ColourUtils.interpolateColor(normal.colorMin.close, eclipse.colorMin.close, strength),
      far: ColourUtils.interpolateColor(normal.colorMin.far, eclipse.colorMin.far, strength)
    },
    colorMed: {
      close: ColourUtils.interpolateColor(normal.colorMed.close, eclipse.colorMed.close, strength),
      far: ColourUtils.interpolateColor(normal.colorMed.far, eclipse.colorMed.far, strength)
    },
    colorMax: {
      close: ColourUtils.interpolateColor(normal.colorMax.close, eclipse.colorMax.close, strength),
      far: ColourUtils.interpolateColor(normal.colorMax.far, eclipse.colorMax.far, strength)
    }
  };
}

function applySolarEclipseLayer(): void {
  const weather = maplebirch.dynamic.Weather;

  // 地点与反射沿用原版的日夜混色，只在日蚀时压暗太阳。
  for (const effect of ['locationImage', 'locationReflective']) {
    weather.addEffect(
      effect,
      {
        effects: [
          {},
          {
            bindings: {
              sunFactor(this: any): number {
                const factor = this.renderInstance.orbitals.sun.factor;
                return Weather.solarEclipse && factor > 0 ? Math.min(factor * 0.05, 0.05) : factor;
              }
            }
          }
        ]
      },
      'merge'
    );
  }

  // 日蚀期间隐藏原版太阳。
  weather.addLayer(
    'sun',
    {
      effects: [
        {
          drawCondition(this: any): boolean {
            return !Weather.solarEclipse && this.renderInstance.orbitals.sun.factor > -0.5 && !this.renderInstance.sidebarSkyDisabled;
          }
        }
      ]
    },
    'merge'
  );

  // 追加 7 张日蚀太阳图。
  weather.addLayer(
    'sun',
    {
      effects: Array.from({ length: 7 }, (_, index) => ({
        effect: 'skyOrbital',
        drawCondition(this: any): boolean {
          return (
            Weather.solarEclipse && this.renderInstance.orbitals.sun.factor > -0.5 && !this.renderInstance.sidebarSkyDisabled && maplebirch.get('CelestialAnomalies')!.eclipse.stageIndex === index
          );
        },
        params: {
          images: {
            orbital: `img/misc/sky/solar-eclipse-${index}.png`
          }
        },
        bindings: {
          position(this: any): any {
            return this.renderInstance.orbitals.sun.position;
          }
        }
      }))
    },
    'concat'
  );

  // 日蚀天空渐变。
  const skyGradient = {
    effect: 'skyGradiant',
    drawCondition(this: any): boolean {
      return Weather.solarEclipse && !this.renderInstance.sidebarSkyDisabled;
    },
    params: {
      radius: 384
    },
    bindings: {
      color: () => skyColors(maplebirch.get('CelestialAnomalies')!.eclipse.strength),
      position(this: any): any {
        return this.renderInstance.orbitals.sun.position;
      },
      factor(this: any): number {
        return this.renderInstance.orbitals.sun.factor;
      }
    }
  };

  ['bannerSky', 'sky'].forEach(layer => {
    weather.addLayer(
      layer,
      {
        effects: [
          {},
          {},
          {
            drawCondition(this: any): boolean {
              return !Weather.solarEclipse && !this.renderInstance.sidebarSkyDisabled;
            }
          }
        ]
      },
      'merge'
    );

    weather.addLayer(layer, { effects: [skyGradient] }, 'concat');
  });

  // 日蚀太阳光晕。
  [
    {
      layer: 'bannerSunGlow',
      radius: 100,
      diameter: 28,
      factor(this: any): number {
        return this.renderInstance.orbitals.sun.factor;
      }
    },
    {
      layer: 'sunGlow',
      radius: 82,
      diameter: 24,
      factor(): number {
        return Math.max(0.3, maplebirch.get('CelestialAnomalies')!.eclipse.strength);
      }
    }
  ].forEach(({ layer, radius, diameter, factor }) => {
    weather.addLayer(
      layer,
      {
        effects: [
          {
            drawCondition(this: any): boolean {
              return !Weather.solarEclipse && this.renderInstance.orbitals.sun.factor > -0.7 && !Weather.isOvercast && !this.renderInstance.sidebarSkyDisabled;
            }
          }
        ]
      },
      'merge'
    );

    weather.addLayer(
      layer,
      {
        effects: [
          {
            effect: 'outerRadialGlow',
            drawCondition(this: any): boolean {
              return Weather.solarEclipse && this.renderInstance.orbitals.sun.factor > -0.7 && !Weather.isOvercast && !this.renderInstance.sidebarSkyDisabled;
            },
            params: {
              outerRadius: radius,
              colorInside: {
                dark: '#f0e5d944',
                med: '#f0e5d944',
                bright: '#f0e5d944'
              },
              colorOutside: {
                dark: '#2d1f0000',
                med: '#2d1f0000',
                bright: '#2d1f0000'
              },
              cutCenter: false,
              diameter
            },
            bindings: {
              position(this: any): any {
                return this.renderInstance.orbitals.sun.position;
              },
              factor
            }
          }
        ]
      },
      'concat'
    );
  });

  // 日蚀期间提前显示星空。
  ['bannerStarField', 'starField'].forEach(layer => {
    weather.addLayer(
      layer,
      {
        effects: [
          {
            drawCondition(this: any): boolean {
              return (this.renderInstance.orbitals.sun.factor < 0.75 || Weather.solarEclipse) && !this.renderInstance.sidebarSkyDisabled;
            }
          }
        ]
      },
      'merge'
    );
  });

  // 云、雾等图层增加独立的日蚀染色层。
  const eclipseTint = (color: string) => ({
    effect: 'colorOverlay',

    drawCondition(this: any): boolean {
      return Weather.solarEclipse && !this.renderInstance.sidebarSkyDisabled;
    },

    compositeOperation: 'source-atop',

    params: {
      dayStateColors: {
        nightDark: color,
        nightBright: color,
        day: color,
        dawnDusk: color,
        bloodMoon: color
      },
      darkenFactor: 0,
      darkenTarget: '#000000'
    }
  });

  [
    { name: 'bannerClouds', color: '#5d4f20aa' },
    { name: 'bannerOvercastClouds', color: '#5d4f20aa' },
    { name: 'bannerCirrusClouds', color: '#5d4f20aa' },

    { name: 'clouds', color: '#5d4f20aa' },
    { name: 'overcastClouds', color: '#5d4f20aa' },
    { name: 'cirrusClouds', color: '#5d4f20aa' },

    { name: 'fog', color: '#3d2e10cc' },
    { name: 'fogOverlay', color: '#3d2e10cc' }
  ].forEach(({ name, color }) => {
    weather.addLayer(
      name,
      {
        effects: [eclipseTint(color)]
      },
      'concat'
    );
  });

  // 直接改 params 会把普通天气也染成日蚀色。
  const tint = (color: string) => ({
    bindings: Object.fromEntries(
      ['sunTint', 'groundDayTint', 'dawnDuskTint', 'groundDawnDuskTint'].map(key => [
        key,
        function (this: any) {
          return Weather.solarEclipse ? color : this.params[key];
        }
      ])
    )
  });
  const rain = tint('#2a1a4aaa');
  const snow = tint('#d8c58aaa');
  weather.addLayer('bannerPrecipitation', { effects: [rain, rain, {}, snow, snow] }, 'merge');
  weather.addLayer('precipitation', { effects: [rain, {}, snow, snow] }, 'merge');
}

export default applySolarEclipseLayer;
