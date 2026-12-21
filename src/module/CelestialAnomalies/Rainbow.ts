const afterRain = 90 * 60;
const minimumForecast = 30 * 60;

export default class Rainbow {
  public static record(previous?: DateTime): void {
    const sky = V.CelestialAnomalies;
    if (!sky) return;
    const now = Time.date.timeStamp;
    if (Weather.precipitation !== 'none') {
      sky.rain = Weather.isFreezing ? null : now;
      return;
    }
    if (previous && !Weather.isFreezing) sky.rain = this.lastRain(previous.timeStamp) ?? sky.rain;
  }

  private static lastRain(previous: number): number | null {
    const now = Time.date.timeStamp;
    const points = V.weatherObj.keypointsArr;
    const since = Math.max(previous, now - afterRain);
    let rain = null;
    const threshold = Weather.genSettings.weatherTypes.find((type: { precipitationIntensity: number }) => type.precipitationIntensity > 0).value - 0.5;
    for (let i = 1; i < points.length && points[i - 1].timestamp < now; i++) {
      const start = points[i - 1];
      const end = points[i];
      if (end.timestamp < since || start.value < threshold || end.value > threshold) continue;
      const stop = start.timestamp + ((start.value - threshold) / (start.value - end.value)) * (end.timestamp - start.timestamp);
      if (stop >= since && stop <= now) rain = Math.floor(stop);
    }
    return rain;
  }

  private static visible(date: DateTime, weather: { name: string; precipitationIntensity: number; overcast: number }, overcast: number, rain: number | null): boolean {
    if (weather.precipitationIntensity > 0) {
      if (weather.name !== 'lightPrecipitation' || overcast > weather.overcast) return false;
    } else {
      if (rain == null) return false;
      const elapsed = date.timeStamp - rain;
      if (elapsed < 0 || elapsed >= afterRain || overcast >= 0.7) return false;
    }
    const sun = (Weather.banner ?? Weather.sidebar).orbitals.sun?.getFactor(date);
    return sun > 0.15 && sun < 0.97 && Weather.FogGeneration.getFog(date) < 0.6;
  }

  public static get active(): boolean {
    if (!V.options?.maplebirch?.CelestialAnomalies?.Rainbow || Weather.sidebar.sidebarSkyDisabled || Weather.solarEclipse || Weather.bloodMoon) return false;
    const rain = Weather.banner && !Weather.isFreezing ? this.lastRain(0) : V.CelestialAnomalies.rain;
    return this.visible(Time.date, Weather.current, Weather.overcast, rain);
  }

  public static refresh(): void {
    const sky = V.CelestialAnomalies;
    if (!sky) return;
    const now = Time.date.timeStamp;
    const ongoing = sky.stored.rainbow.find(event => event.start <= now && now < event.end);
    const events: typeof sky.stored.rainbow = [];
    sky.stored.rainbow = events;
    const points = V.weatherObj?.keypointsArr;
    if (!points?.length || !Weather.sidebar.orbitals.sun) return;

    const types = Weather.genSettings.weatherTypes;
    const horizon = Math.min(points.at(-1).timestamp, V.weatherObj.fogKeypoints?.at(-1)?.timestamp ?? Infinity);
    const eclipses = sky.stored.solar_eclipse.map(event => {
      const midnight = new DateTime(event.year, event.month, event.day).timeStamp;
      return { start: midnight + event.start, end: midnight + event.end };
    });
    const step = 300;
    let time = Math.ceil(now / step) * step;
    let span = { start: ongoing?.start ?? time, end: time };
    let rain = sky.rain;
    for (let i = 1; i < points.length && time < horizon; i++) {
      const start = points[i - 1];
      const end = points[i];
      if (end.timestamp <= start.timestamp) continue;
      const from = types[start.value];
      const to = types[end.value];
      const delta = to.overcast - from.overcast;
      const until = Math.min(end.timestamp, horizon);
      for (; time < until; time += step) {
        const fraction = Math.max(0, (time - start.timestamp) / (end.timestamp - start.timestamp));
        const weather = types[Math.round(from.value + (to.value - from.value) * fraction)];
        if (!weather.precipitationIntensity && (rain == null || time - rain >= afterRain)) continue;
        const date = new DateTime(time);
        if (weather.precipitationIntensity) {
          const month = V.weatherObj.monthlyTemperatures.find((entry: { m: number }) => entry.m === date.month);
          rain = month?.t[date.day - 1] > 0 ? time : null;
        }
        const cloud = from.overcast + delta * (delta > 0 ? Math.min(1, fraction / 0.75) : fraction);
        const overcast = Math.max(weather.overcast, Math.round(cloud * 100) / 100);
        if (!this.visible(date, weather, overcast, rain) || Weather.getBloodMoon(date)) continue;
        if (V.options.maplebirch.CelestialAnomalies.SolarEclipse && eclipses.some(event => event.start <= time && time <= event.end)) continue;
        if (span.end !== time) {
          if (events.length === 4) return;
          span = { start: time, end: time };
        }
        span.end = Math.min(time + step, horizon);
        if (span.end - span.start >= minimumForecast && events.at(-1) !== span) events.push(span);
      }
    }
  }

  public static init(): void {
    const native = Weather.Renderer.Layers.layers.get('rainbow');
    if (!native) return;
    void native.loadPromises[0].then(() => {
      const [bow] = native.effects;
      const original = bow.drawCondition;
      bow.drawCondition = function () {
        return !Weather.solarEclipse && (Weather.rainbow || original.call(this));
      };
    });
    const layer = new Weather.Renderer.Layer(native.name, native.blur, native.zIndex);
    layer.addEffect(
      'rainbow',
      {
        innerRadius: 36.5,
        thickness: 5,
        offsetX: 12,
        bottomOffset: 31,
        arcDegrees: 90,
        blur: 0.8,
        baseOpacity: 0.65,
        colors: ['#6328ff', '#005aff', '#57ffe9', '#fff982', '#ff6505', '#ff255b']
      },
      {},
      () => Weather.rainbow
    );
    Weather.sidebar.layers.set(layer.name, layer);
    setup.WeatherBindings.rainbow = { variable: () => Weather.rainbow, layers: [layer.name] };
    Weather.Observables.objects.rainbow = new window.ObservableValue(null);
  }
}
