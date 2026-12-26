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
  voyage: 'cave' | 'stop' | null;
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

  // 船上仍有原版行程时，临时停靠不改变它的目的地或剩余天数。
  public sail(): void {
    const cave = V.MoreTransformations.treasure;
    if (V.passage === 'Pirate Smuggler Entrance 4') {
      if (!V.pirate_journey) {
        V.pirate_journey = 7;
        cave.voyage = 'cave';
      }
      return;
    }
    if (V.passage === 'Pirate Zephyr Island Ask' && V.passagePrev !== 'Deadwood Reblooms Coin Zephyr') {
      cave.voyage = null;
      return;
    }
    if (V.location === 'pirate_ship' && V.pirate_journey && V.passage !== 'Pirate Return' && V.passage !== 'Pirate Passout Wake') return;
    if (V.location === 'island' && V.passage.startsWith('Deadwood Reblooms Coin ')) return;

    if (cave.voyage === 'cave') delete V.pirate_journey;
    cave.voyage = null;
    cave.together = false;
  }

  public get discussion(): boolean {
    const { found, together, voyage, zephyr_coins, crew_coins, agreed } = V.MoreTransformations.treasure;
    if (!found || !C.npc.Zephyr.init || !this.ready || V.combat) return false;
    if (V.passage === 'Deadwood Reblooms Coin Cave') return together && zephyr_coins > 0 && !agreed;
    if (V.passage === 'Smuggler Pub Zephyr') return !voyage;
    return V.passage === 'Pirate Zephyr' && (!voyage || (zephyr_coins > 0 && (!agreed || crew_coins > 0)));
  }

  public get museum(): boolean {
    const { found, coins, museum_coins, survey, bound } = V.MoreTransformations.treasure;
    return this.ready && !V.combat && found && (coins > 0 || museum_coins > 0 || (survey === 'sketched' && !bound));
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

  // 船员的两枚收齐前，船长保留自己的那枚，免得失去追讨的入口。
  public get captain(): boolean {
    const { together, agreed, zephyr_coins, crew_coins } = V.MoreTransformations.treasure;
    return together && agreed && zephyr_coins > 0 && !crew_coins;
  }

  public get returning(): boolean {
    const { bound, coins } = V.MoreTransformations.treasure;
    return this.open && bound && (coins > 0 || this.captain);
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
    if (this.captain) cave.zephyr_coins = 0;
    cave.scene = 'part_returned';
    if (this.missing) return true;

    if (!cave.returns) window.statChange.stress(-12);
    cave.bound = cave.agreed = false;
    cave.returns++;
    const cursed = maplebirch.npc.Transformation.level('Zephyr', 'undead') > 0;
    cave.scene = cursed && cave.together ? 'cured_together' : 'cured';
    maplebirch.char.transformation.setTransform('undead', 0);
    if (cursed) maplebirch.npc.Transformation.clear('Zephyr', 'undead');
    return true;
  }
}
