// ./src/modules/CelestialAnomalies.ts

import Module from './Module';
import SolarEclipse from './CelestialAnomalies/SolarEclipse';
import MeteorShower from './CelestialAnomalies/MeteorShower';
import { DEFAULT_CELESTIAL_ANOMALIES_STATE } from './constants/celestial-anomalies';

function formatTime(timestamp: number): string {
  const date = new DateTime(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.year).padStart(4, '0')}-${pad(date.month)}-${pad(date.day)} ${pad(date.hour)}:${pad(date.minute)}`;
}

class CelestialAnomalies extends Module {
  static readonly options = {
    SolarEclipse: true,
    MeteorShower: true
  };

  private readonly solarEclipse: SolarEclipse;
  private readonly meteorShower: MeteorShower;

  public constructor(core: typeof maplebirch) {
    super(core, 'CelestialAnomalies', DEFAULT_CELESTIAL_ANOMALIES_STATE);
    this.solarEclipse = new SolarEclipse(core);
    this.meteorShower = new MeteorShower(core);
  }

  get SolarEclipsePhase() {
    return this.solarEclipse.phase;
  }

  get SolarEclipseStageIndex() {
    return this.solarEclipse.stageIndex;
  }

  get SolarEclipseActive() {
    return this.solarEclipse.active;
  }

  private get eclipseWindows() {
    return this.solarEclipse.stored.map(event => {
      const midnight = new DateTime(event.year, event.month, event.day).timeStamp;
      return { start: midnight + event.start, end: midnight + event.end };
    });
  }

  get SolarEclipseStored() {
    return this.eclipseWindows.map(event => ({ start: formatTime(event.start), end: formatTime(event.end) }));
  }

  get MeteorShowerActive() {
    return this.meteorShower.active;
  }

  get MeteorShowerPhase() {
    return this.meteorShower.phase;
  }

  get MeteorShowerStrength() {
    return this.meteorShower.strength;
  }

  get MeteorShowerStored() {
    return this.meteorShower.stored.map(event => ({ start: formatTime(event.start), end: formatTime(event.end) }));
  }

  public get calendar() {
    const options = V.options?.maplebirch?.CelestialAnomalies;
    if (!V.CelestialAnomalies) return [];
    const now = Time.date.timeStamp;
    const events: { kind: 'eclipse' | 'meteor'; start: number; end: number }[] = [];
    const eclipse = options?.SolarEclipse && this.eclipseWindows.find(event => event.end >= now);
    const meteor = options?.MeteorShower && this.meteorShower.stored.find(event => event.end >= now);
    if (eclipse) events.push({ kind: 'eclipse', ...eclipse });
    if (meteor) events.push({ kind: 'meteor', start: meteor.start, end: meteor.end });
    return events.sort((a, b) => a.start - b.start);
  }

  public preInit(): void {
    super.preInit();
    this.solarEclipse.preInit();
    this.meteorShower.preInit();
    // 跳转前的日历只保留当时的未来时段，向过去跳转时需从保存的种子重算。
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-celestial-calendar', {
      action: data => {
        const rewind = data.direction === 'backward';
        this.solarEclipse.refresh(rewind);
        this.meteorShower.refresh(rewind);
      }
    });
    // 保留原版宏处理普通天气，仅天象活动期间换图，并复用原版 skybox 提示。
    this.core.tool.macro.wrap('weatherIcon', function (next) {
      if (!Weather.solarEclipse && !Weather.meteorShower) return next();
      const weatherState = typeof Weather.current.iconType === 'function' ? Weather.current.iconType() : (Weather.current.iconType ?? 'clear');
      const anomaly = Weather.solarEclipse ? 'solar-eclipse' : 'meteor-shower';
      const path = `img/ui/weather/${anomaly}-${weatherState}.png`;
      const iconDiv = $('<div />', { id: 'weatherIcon' });
      const iconImg = $('<img />');
      iconImg.attr('src', path);
      Weather.Tooltips.skybox(iconImg);
      iconDiv.append(iconImg);
      iconDiv.appendTo(this.output);
    });
    this.core.once(':storyready', () => {
      $('#weatherIcon').replaceWith(this.core.SugarCube.Wikifier.wikifyEval('<<weatherIcon>>'));
    });
    this.core.var.options.define('CelestialAnomalies', CelestialAnomalies.options);
    this.solarEclipse.apply();
    this.meteorShower.apply();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly CelestialAnomalies: CelestialAnomalies;
  }
}

export default CelestialAnomalies;
