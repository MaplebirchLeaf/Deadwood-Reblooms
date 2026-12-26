export interface TreasureState {
  found: boolean;
  room: string;
  torch: number;
  visited: string[];
  scene: string;
  inscription: boolean;
  journal: boolean;
  shortcut: boolean;
  guardian: string;
  coins: number;
  zephyr_coins: number;
  crew_coins: number;
  museum_coins: number;
  bound: boolean;
  returns: number;
  appraised: boolean;
  survey: 'sketched' | 'filed' | null;
  together: boolean;
  voyage: boolean;
  origin: string;
  agreed: boolean;
}

export default class Coins {
  public get ready(): boolean {
    return !V.possessed && !V.statFreeze && !V.replayScene && !V.frozenValues && !V.nextPassage && !V.nextPassageCheck;
  }

  public get discover(): boolean {
    return this.ready && !V.combat && V.location === 'island' && V.island.explore === 'shore' && V.island.explore_count >= 6 && !V.MoreTransformations.treasure.found;
  }

  private get open(): boolean {
    const { room, guardian } = V.MoreTransformations.treasure;
    return this.ready && !V.combat && V.location === 'island' && room === 'vault' && guardian === 'cleared' && !window.pcAreArmsBound('both');
  }

  public get share(): boolean {
    const { together, bound, returns, journal, inscription, appraised } = V.MoreTransformations.treasure;
    return together && !bound && !returns && !journal && !inscription && !appraised;
  }

  // 借给博物馆和分给船员的金币也离开了石箱。
  private get missing(): number {
    const { coins, zephyr_coins, crew_coins, museum_coins } = V.MoreTransformations.treasure;
    return coins + zephyr_coins + crew_coins + museum_coins;
  }

  public get choices(): number[] {
    if (!this.open) return [];
    const left = 882 - this.missing - (this.share ? 3 : 0);
    return [1, 3].filter(amount => amount <= left);
  }

  public get returning(): boolean {
    const { bound, coins, together, agreed, zephyr_coins } = V.MoreTransformations.treasure;
    return this.open && bound && (coins > 0 || (together && agreed && zephyr_coins > 0));
  }

  public take(amount: number): void {
    if (!this.choices.includes(amount)) return;
    const cave = V.MoreTransformations.treasure;
    if (this.share) {
      cave.zephyr_coins = 3;
      cave.agreed = false;
      maplebirch.npc.Transformation.set('Zephyr', 'undead', 1);
    }
    cave.coins += amount;
    cave.scene = cave.bound ? 'more_gold' : 'first_gold';
    if (cave.bound) return;
    if (!cave.returns) window.statChange.stress(10);
    cave.bound = true;
    maplebirch.char.transformation.setTransform('undead', 1);
  }

  public restore(): boolean {
    if (!this.returning) return false;
    const cave = V.MoreTransformations.treasure;
    cave.coins = 0;
    if (cave.together && cave.agreed) cave.zephyr_coins = 0;
    cave.scene = 'part_returned';
    if (this.missing) return true;

    if (!cave.returns) window.statChange.stress(-12);
    cave.bound = cave.agreed = false;
    cave.returns++;
    const together = maplebirch.npc.Transformation.level('Zephyr', 'undead') > 0;
    cave.scene = together ? 'cured_together' : 'cured';
    maplebirch.char.transformation.setTransform('undead', 0);
    if (together) maplebirch.npc.Transformation.set('Zephyr', 'undead', 0);
    return true;
  }
}
