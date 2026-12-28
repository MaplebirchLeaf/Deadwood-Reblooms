import type CelestialAnomalies from '../CelestialAnomalies';

const stages = [0, 0.04, 0.16, 0.36, 0.64, 0.84, 0.96, 1];
const brightnessLoss = [0, 0.25, 0.5, 1, 1, 0.5, 0.25, 0];

export default class SolarEclipse {
  public constructor(private readonly sky: typeof CelestialAnomalies) {}

  public get next() {
    if (!V.options?.maplebirch?.CelestialAnomalies?.SolarEclipse) return;
    const now = Time.date.timeStamp;
    return V.CelestialAnomalies?.stored?.solar_eclipse.find(event => event.end >= now);
  }

  private get progress(): number | undefined {
    const eclipse = this.next;
    const now = Time.date.timeStamp;
    if (eclipse && eclipse.start <= now) return (now - eclipse.start) / (eclipse.end - eclipse.start);
  }

  public get active(): boolean {
    return this.progress !== undefined;
  }

  public get phase(): number {
    return this.progress ?? 0;
  }

  public get stageIndex(): number {
    const phase = this.phase;
    let index = 0;
    while (index < stages.length - 2 && phase >= stages[index + 1]) index++;
    return index;
  }

  public get strength(): number {
    return maplebirch.numpy.interp(this.phase, stages, brightnessLoss);
  }

  public refresh(rebuild = false): void {
    const stored = V.CelestialAnomalies?.stored;
    if (!stored) return;
    const now = Time.date.timeStamp;
    if (!rebuild && stored.solar_eclipse[0]?.end >= now) return;

    stored.solar_eclipse = this.sky.forecast(Time.date.midnight.addHours(12), noon => {
      if (noon.moonPhaseFraction !== 0 || new DateTime(noon).addDays(-1).moonPhaseFraction === 0) return;
      const random = this.sky.sample('eclipse', noon, 2);
      if (!random) return;
      const minutes = Math.clamp(Math.round(random.normal(450, 40) / 5) * 5, 360, 540);
      const start = noon.midnight.timeStamp + random.integers(9 * 12, 18 * 12 - minutes / 5 + 1) * 300;
      const end = start + minutes * 60;
      if (end >= now) return { start, end };
    });
  }
}
