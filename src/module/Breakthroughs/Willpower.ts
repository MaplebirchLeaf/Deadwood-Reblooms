import type Breakthroughs from '../Breakthroughs';

export default class Willpower {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get unlock(): boolean {
    const { prison } = V.ivoryWraith;
    return this.breakthroughs.qualified('willpower') && numberOfEarSlime(true) === 2 && prison.presence === 'present' && prison.searchProgress >= 4;
  }

  // 疼痛达到 200 时，护盾再吸收 100 点溢出。低于 100 后可重新触发。
  public absorbPain(value: number): number {
    if (!V.Breakthroughs.traits.willpower || V.combat !== 1 || V.gamemode === 'soft') {
      this.reset();
      return value;
    }

    const shield = V.Breakthroughs.willpower.pain_shield;
    if (value < 100) {
      this.reset();
      delete V.willpowerpain;
    } else if (shield.ready && value >= 200) {
      shield.ready = false;
      shield.remaining = 100;
      delete V.willpowerpain;
    }
    if (shield.remaining > 0 && value > 200) {
      shield.remaining = Math.max(0, shield.remaining - (value - 200));
      return 200;
    }
    return value;
  }

  public checkPain(value: number): boolean {
    this.absorbPain(Math.min(value, 200));
    if (!V.Breakthroughs.willpower.pain_shield.remaining) return true;
    delete V.willpowerpain;
    return false;
  }

  public reset(): void {
    const shield = V.Breakthroughs.willpower.pain_shield;
    shield.remaining = 0;
    shield.ready = true;
  }
}
