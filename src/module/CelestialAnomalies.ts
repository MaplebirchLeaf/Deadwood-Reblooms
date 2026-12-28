import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/CelestialAnomalies.yaml';
import SolarEclipse from './CelestialAnomalies/SolarEclipse';
import MeteorShower from './CelestialAnomalies/MeteorShower';
import Rainbow from './CelestialAnomalies/Rainbow';
import Aurora from './CelestialAnomalies/Aurora';
import Banner from './CelestialAnomalies/Banner';
import applySolarEclipseLayer from './CelestialAnomalies/SolarEclipseLayer';
import applyMeteorShowerLayer from './CelestialAnomalies/MeteorShowerLayer';

export default class CelestialAnomalies implements Module {
  public static sample(kind: 'eclipse' | 'meteor' | 'aurora', date: DateTime, odds: number) {
    const random = maplebirch.get('DeadwoodReblooms')!.rand(`${kind}:${date.timeStamp}`);
    if (random.int(1, odds) === 1) return maplebirch.numpy.random.from(random);
  }

  public static night(date: DateTime) {
    if (Time.isBloodMoon(date)) return;
    const meteor = this.sample('meteor', date, 45);
    if (meteor) return { meteor };
    if (Time.getSeason(date) === 'winter' && this.sample('aurora', date, 8)) return { aurora: true };
  }

  public static forecast<T>(date: DateTime, predict: (date: DateTime) => T | undefined): T[] {
    const events: T[] = [];
    for (let day = 0; events.length < 4 && day < 1095; day++, date.addDays(1)) {
      const event = predict(date);
      if (event) events.push(event);
    }
    return events;
  }

  public readonly banner = Banner;
  public readonly eclipse = new SolarEclipse(CelestialAnomalies);
  public readonly meteor = new MeteorShower(CelestialAnomalies);
  public readonly aurora = new Aurora(CelestialAnomalies);

  public constructor(private readonly core: typeof maplebirch) {}

  public get calendar() {
    const options = V.options?.maplebirch?.CelestialAnomalies;
    const now = Time.date.timeStamp;
    const events: { kind: 'eclipse' | 'meteor' | 'rainbow' | 'aurora'; start: number; end: number }[] = [];
    const eclipse = this.eclipse.next;
    if (eclipse) events.push({ kind: 'eclipse', ...eclipse });
    const meteor = this.meteor.next;
    if (meteor) events.push({ kind: 'meteor', ...meteor });
    const rainbow = options?.Rainbow && V.CelestialAnomalies.stored.rainbow.find(event => event.end > now);
    if (rainbow) events.push({ kind: 'rainbow', ...rainbow });
    const aurora = this.aurora.next;
    if (aurora) events.push({ kind: 'aurora', ...aurora });
    return events.sort((a, b) => a.start - b.start);
  }

  public preInit(): void {
    const deadwoodreblooms = this.core.get('DeadwoodReblooms')!;
    const defaults = this.core.yaml.load(yaml) as { state: typeof V.CelestialAnomalies; options: Record<string, boolean> };
    this.core.var.options.define('CelestialAnomalies', defaults.options);
    this.core.on(':variable', source => {
      this.core.utils.fill(V, { CelestialAnomalies: defaults.state });
      // 原版在 variablesStart2 才设置开局日期并生成天气。
      if (source !== 'gameStartOnly') this.refresh(true);
    });
    this.core.dynamic.Time.add('onDay', 'deadwood-reblooms:celestial-calendar', { action: () => this.refresh(), exact: true });
    this.core.dynamic.Time.add('onTimeTravel', 'deadwood-reblooms:celestial-calendar', {
      action: data => {
        V.CelestialAnomalies.rain = null;
        V.CelestialAnomalies.stored.rainbow = [];
        this.refresh(data.direction === 'backward');
      }
    });
    this.core.dynamic.Time.add('onAfter', 'deadwood-reblooms:rainbow', { action: data => Rainbow.record(data.prevDate) });
    this.core.on(':onWeather', change => {
      if (!change) return;
      Rainbow.record();
      Rainbow.refresh();
    });
    deadwoodreblooms.debug.register('CelestialAnomalies', {
      title: ['Celestial Anomalies', '天体异象'],
      tests: [
        ['Preview a solar eclipse', '预览日蚀', "<<deadwood-reblooms-debug-sky 'eclipse'>>"],
        ['Preview a meteor shower', '预览流星雨', "<<deadwood-reblooms-debug-sky 'meteor'>>"],
        ['Preview a rainbow', '预览彩虹', "<<deadwood-reblooms-debug-sky 'rainbow'>>"],
        ['Preview an aurora', '预览极光', "<<deadwood-reblooms-debug-sky 'aurora'>>"],
        ['Preview banners', '横幅预览', "<<run maplebirch.get('CelestialAnomalies').banner.open()>>"]
      ]
    });
    applySolarEclipseLayer();
    applyMeteorShowerLayer();
    this.aurora.init();
  }

  private refresh(rebuild = false): void {
    this.eclipse.refresh(rebuild);
    this.meteor.refresh(rebuild);
    this.aurora.refresh(rebuild);
    Rainbow.refresh();
  }
}
