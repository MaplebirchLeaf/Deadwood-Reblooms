import Achievements from './Achievements';
import Module from './Module';
import Orchard from './Countryside/Orchard';
import Remy from './Countryside/Remy';
import { DEFAULT_COUNTRYSIDE_STATE } from './constants/countryside';

export default class Countryside extends Module {
  public readonly orchard = new Orchard(this.core);
  public readonly remy = new Remy(this.core, this.orchard);

  public constructor(core: typeof maplebirch) {
    super(core, 'Countryside', DEFAULT_COUNTRYSIDE_STATE);
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Countryside');
    this.remy.preInit();
    this.orchard.preInit();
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
