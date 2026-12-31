import type Vampire from '../Vampire';

export default class Blood {
  public static sun(date: DateTime): number {
    if (!V.outside || V.underwater || Weather.activeRenderer.sidebarSkyDisabled || Weather.isOvercast) return 0;
    return Weather.getSunIntensity(date);
  }

  public static pass(vampire: Vampire, from: number, to: number, daily: number, undead: boolean): void {
    const shade = V.outside && Object.values<{ type: string[] }>(V.worn).some(item => item.type.includes('shade'));
    const level = vampire.level;
    let exposure = 0;
    let hunger = 0;
    const heal = level >= 3 && !V.combat && !undead && V.pain > 0;
    // 血月在整点交接。日照按当地太阳高度分段，整晚睡眠不能按醒来的日照算。
    const step = V.outside && level >= 2 ? 900 : 3600;
    while (from < to) {
      const next = Math.min(to, (Math.floor(from / step) + 1) * step);
      const middle = new DateTime(Math.floor((from + next) / 2));
      const rate = daily / (Time.isBloodMoon(middle) ? 172800 : 86400);
      const seconds = next - from;
      if (level >= 2 && V.outside) exposure += Blood.sun(middle) * seconds;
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
