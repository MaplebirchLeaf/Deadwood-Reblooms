import type Vampire from '../Vampire';

export default class Blood {
  private static get outdoors(): boolean {
    return !!V.outside && !V.underwater && !Weather.activeRenderer.sidebarSkyDisabled && !Weather.isOvercast;
  }

  public static sun(): number {
    return this.outdoors && !Weather.solarEclipse ? Weather.getSunIntensity(Time.date) : 0;
  }

  public static pass(vampire: Vampire, from: number, to: number, daily: number, undead: boolean): void {
    const shade =
      V.outside &&
      Object.values<{ type: string[]; integrity: number; hood?: number; hoodposition?: string }>(V.worn).some(
        item => item.integrity > 0 && item.type.includes('shade') && item.hoodposition !== 'down' && (!item.hood || (item === V.worn.head ? V.worn.upper : V.worn.over_upper).hoodposition === 'up')
      );
    const level = vampire.level;
    let exposure = 0;
    let hunger = 0;
    const heal = level >= 3 && !V.combat && !undead && V.pain > 0;
    // 血月在整点交接。日照按当地太阳高度分段，整晚睡眠不能按醒来的日照算。
    const outdoors = level >= 2 && this.outdoors;
    const step = outdoors ? 900 : 3600;
    // 结算的是刚走过的时间。只扣掉与日蚀重叠的秒数，不能用到达时的天色代替全程。
    const eclipse =
      outdoors &&
      maplebirch.get('CelestialAnomalies') &&
      V.options.maplebirch.CelestialAnomalies.SolarEclipse &&
      V.CelestialAnomalies.stored.solar_eclipse.find(event => event.start < to && event.end > from);
    while (from < to) {
      const next = Math.min(to, (Math.floor(from / step) + 1) * step);
      const middle = new DateTime(Math.floor((from + next) / 2));
      const rate = daily / (Time.isBloodMoon(middle) ? 172800 : 86400);
      const seconds = next - from;
      if (outdoors) {
        const dark = eclipse ? Math.max(0, Math.min(next, eclipse.end) - Math.max(from, eclipse.start)) : 0;
        exposure += Weather.getSunIntensity(middle) * (seconds - dark);
      }
      if (heal && vampire.blood > 750 && V.pain > 0) {
        // 每恢复一点疼痛用两点血。连同自然消耗，算到血液降至 750 的那一刻。
        const pain = V.pain;
        window.statChange.pain(-Math.min(seconds / 120, pain, (vampire.blood - 750) / (2 + 120 * rate)), 1);
        vampire.blood -= Math.max(0, pain - V.pain) * 2;
      }
      for (const threshold of [250, 100, 0]) hunger += Math.clamp(seconds - (vampire.blood - threshold) / rate, 0, seconds);
      vampire.blood -= rate * seconds;
      from = next;
    }
    const burn = (exposure / 60) * (shade ? 0.1 : 1) * (level / 6);
    if (burn && !undead) window.statChange.pain(burn, 1);
    if (burn || hunger) window.statChange.stress(burn / 6 + hunger / 1800);
    if (burn) window.statChange.tiredness(burn, 'pass');
    if (hunger) window.statChange.control(-hunger / 900);
  }
}
