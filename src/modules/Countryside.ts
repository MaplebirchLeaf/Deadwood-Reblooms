import Achievements from './Achievements';
import Module from './Module';
import Apiary from './Countryside/Apiary';
import Berries from './Countryside/Berries';
import CafeSupply from './Countryside/CafeSupply';
import Inventory from './Countryside/Inventory';
import Mushrooms from './Countryside/Mushrooms';
import Orchard from './Countryside/Orchard';

export default class Countryside extends Module {
  public readonly inventory = new Inventory();
  public readonly orchard = new Orchard(this);
  public readonly berries = new Berries(this);
  public readonly mushrooms = new Mushrooms(this);
  public readonly apiary = new Apiary(this);
  public readonly homeApiaries = { lakeside: new Apiary(this, 'lakeside'), sluice: new Apiary(this, 'sluice') };
  public readonly cafe = new CafeSupply(this);

  public constructor(core: typeof maplebirch) {
    super(core, 'Countryside');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Countryside');
    this.orchard.preInit();
    this.berries.preInit();
    this.mushrooms.preInit();
  }

  public canTend(dayState: string = Weather.dayState): boolean {
    return dayState !== 'night' && V.stress < V.stressmax && !window.pcAreArmsBound('both') && !V.replayScene && !V.statFreeze;
  }

  public get sluiceOpen(): boolean {
    return (
      V.farm_stage >= 12 &&
      V.farm?.irrigation >= 9 &&
      !this.orchard.farmInterrupted &&
      !V.combat &&
      !V.possessed &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.eventforced &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !window.isPregnancyEnding() &&
      Weather.dayState !== 'night' &&
      !['storm', 'thunderstorm'].includes(Weather.name)
    );
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Countryside: Countryside;
  }
}
