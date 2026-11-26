import type BirdTower from '../BirdTower';

export default class Windbreak {
  public readonly materials = { wood: 2, fabric: 1 };

  public constructor(private readonly tower: BirdTower) {}

  private get ready(): boolean {
    return V.location === 'tower' && !V.combat && !V.possessed && !V.replayScene && !V.statFreeze && !V.frozenValues && !V.eventforced && !V.nextPassage && !V.nextPassageCheck;
  }

  private get hasChicks(): boolean {
    return this.tower.at('tower').some(child => child.development.activity !== 'hunting');
  }

  public get raining(): boolean {
    return Weather.precipitation === 'rain';
  }

  public notice(): boolean {
    const nest = this.tower.state.nest;
    if (!this.ready || nest.windbreak !== 'unseen' || V.bird.state !== 'home' || !this.raining || !this.hasChicks) return false;
    nest.windbreak = 'planned';
    return true;
  }

  private get hasSupplies(): boolean {
    return Object.entries(this.materials).every(([material, amount]) => V.bird.materials[material] >= amount);
  }

  public get canBuild(): boolean {
    return (
      this.ready &&
      V.passage === 'Bird Tower Build' &&
      this.tower.state.nest.windbreak === 'planned' &&
      V.bird.upgrades.shelter >= 1 &&
      V.bird.clean > 9 &&
      V.tiredness < (C.tiredness.max / 5) * 4 &&
      (V.syndromebird === 1 || V.hunger < 2000) &&
      this.hasSupplies
    );
  }

  public build(): boolean {
    if (!this.ready || V.passage !== 'Bird Tower Build' || this.tower.state.nest.windbreak !== 'planned' || V.bird.upgrades.shelter < 1 || !this.hasSupplies) return false;
    for (const [material, amount] of Object.entries(this.materials)) V.bird.materials[material] -= amount;
    this.tower.state.nest.windbreak = 'built';
    return true;
  }

  public get available(): boolean {
    return this.ready && this.tower.state.nest.windbreak === 'built' && this.hasChicks;
  }

  public get canFeed(): boolean {
    return this.available && this.tower.canFeedAll;
  }

  public feed(): boolean {
    if (!this.canFeed || !this.tower.feed().length) return false;
    this.tower.state.daily.windbreak_fed = true;
    return true;
  }

  public feedOnReturn(): boolean {
    const { nest, daily } = this.tower.state;
    return V.passage === 'Bird Tower' && nest.auto_feed && !daily.windbreak_fed && V.bird.state === 'home' && !V.bird.injured && !npcIsPregnant('Great Hawk') && this.feed();
  }
}
