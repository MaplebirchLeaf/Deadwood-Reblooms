import type CelestialAnomalies from '../CelestialAnomalies';

export interface MeteorShowerStored {
  date: { year: number; month: number; day: number; midnight: number };
  start: number;
  end: number;
}

// 天气描述与流星生成频率共用渐强、盛期、渐弱三个时段。
const stages = [0, 0.2, 0.8, 1];

export default class MeteorShower {
  public constructor(private readonly sky: typeof CelestialAnomalies) {}

  public get stored(): MeteorShowerStored[] {
    return V.CelestialAnomalies?.stored?.meteor_shower ?? [];
  }

  public get next() {
    if (!V.options?.maplebirch?.CelestialAnomalies?.MeteorShower) return;
    const now = Time.date.timeStamp;
    return this.stored.find(event => event.end >= now && (event.start > now || !Weather.bloodMoon));
  }

  private get ongoing() {
    const meteor = this.next;
    if (meteor && meteor.start <= Time.date.timeStamp) return meteor;
  }

  public get active(): boolean {
    return !!this.ongoing;
  }

  public get phase(): number {
    const meteor = this.ongoing;
    return meteor ? (Time.date.timeStamp - meteor.start) / (meteor.end - meteor.start) : 0;
  }

  public get stageIndex(): number {
    const phase = this.phase;
    return phase < stages[1] ? 0 : phase > stages[2] ? 2 : 1;
  }

  public get strength(): number {
    return maplebirch.numpy.interp(this.phase, stages, [0, 1, 1, 0]);
  }

  public refresh(rebuild = false): void {
    const stored = V.CelestialAnomalies?.stored;
    if (!stored) return;
    const now = Time.date.timeStamp;
    if (!rebuild && stored.meteor_shower[0]?.end >= now) return;
    stored.meteor_shower = this.sky.forecast(Time.date.midnight.addDays(-1).addHours(21), night => {
      const random = this.sky.night(night)?.meteor;
      if (!random) return;
      const start = night.timeStamp + random.integers(0, 36) * 300;
      const minutes = Math.clamp(Math.round(random.normal(270, 40) / 5) * 5, 210, 360);
      const end = start + minutes * 60;
      if (end < now) return;
      return { date: { year: night.year, month: night.month, day: night.day, midnight: night.midnight.timeStamp }, start, end };
    });
  }
}
