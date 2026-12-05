import Module from './Module';
import SolarEclipse from './CelestialAnomalies/SolarEclipse';
import MeteorShower from './CelestialAnomalies/MeteorShower';

class CelestialAnomalies extends Module {
  static readonly options = {
    SolarEclipse: true,
    MeteorShower: true
  };

  public readonly eclipse: SolarEclipse;
  public readonly meteor: MeteorShower;

  public constructor(core: typeof maplebirch) {
    super(core, 'CelestialAnomalies');
    this.eclipse = new SolarEclipse(core);
    this.meteor = new MeteorShower(core);
  }

  public get calendar() {
    const options = V.options?.maplebirch?.CelestialAnomalies;
    if (!V.CelestialAnomalies) return [];
    const now = Time.date.timeStamp;
    const events: { kind: 'eclipse' | 'meteor'; start: number; end: number }[] = [];
    if (options?.SolarEclipse) {
      for (const event of this.eclipse.stored) {
        const midnight = new DateTime(event.year, event.month, event.day).timeStamp;
        if (midnight + event.end < now) continue;
        events.push({ kind: 'eclipse', start: midnight + event.start, end: midnight + event.end });
        break;
      }
    }
    const meteor = options?.MeteorShower && this.meteor.stored.find(event => event.end >= now);
    if (meteor) events.push({ kind: 'meteor', start: meteor.start, end: meteor.end });
    return events.sort((a, b) => a.start - b.start);
  }

  public preInit(): void {
    super.preInit();
    this.eclipse.preInit();
    this.meteor.preInit();
    // 跳转前的日历只保留当时的未来时段，向过去跳转时需从保存的种子重算。
    this.core.dynamic.regTimeEvent('onTimeTravel', ':deadwood-reblooms-celestial-calendar', {
      action: data => {
        const rewind = data.direction === 'backward';
        this.eclipse.refresh(rewind);
        this.meteor.refresh(rewind);
      }
    });
    this.core.var.options.define('CelestialAnomalies', CelestialAnomalies.options);
    this.eclipse.apply();
    this.meteor.apply();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly CelestialAnomalies: CelestialAnomalies;
  }
}

export default CelestialAnomalies;
