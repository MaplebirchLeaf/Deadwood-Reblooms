// 共用昼夜和积雪四张底图的地点。船只和没有夜景图的庄园保留各自的图层。
export const base = {
  default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
  snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
  night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
  snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
};

export const outdoors = {
  fogDistributionCurve: 1,
  rainSplashEnabled: true,
  fogEnabled: true,
  groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
};

export const workshop = {
  base,
  emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#f6d49edd', size: 3, intensity: 0.65 },
  weather: outdoors
};
