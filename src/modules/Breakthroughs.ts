import Achievements from './Achievements';
import boosts from '../assets/breakthroughs/boosts.json';
import progress from '../assets/breakthroughs/progress.json';
import Module from './Module';
import { DEFAULT_BREAKTHROUGHS_STATE, type BreakthroughsAttribute, type BreakthroughsTrait } from './constants/breakthroughs';
import Beauty from './Breakthroughs/Beauty';
import Deviancy from './Breakthroughs/Deviancy';
import DivineTransformations from './Breakthroughs/DivineTransformations';
import Exhibitionism from './Breakthroughs/Exhibitionism';
import HandGrip from './Breakthroughs/HandGrip';
import NPCDoublePenetration from './Breakthroughs/NPCDoublePenetration';
import Physique from './Breakthroughs/Physique';
import Promiscuity from './Breakthroughs/Promiscuity';
import Willpower from './Breakthroughs/Willpower';

class Breakthroughs extends Module {
  public readonly boosts = boosts;
  public readonly progress = progress;
  public readonly beauty: Beauty;
  public readonly deviancy: Deviancy;
  public readonly divineTransformations = new DivineTransformations();
  public readonly exhibitionism: Exhibitionism;
  public readonly handGrip = new HandGrip();
  public readonly NPCDoublePenetration = new NPCDoublePenetration();
  public readonly physique: Physique;
  public readonly promiscuity: Promiscuity;
  public readonly willpower: Willpower;
  private readonly attributes: BreakthroughsAttribute[] = ['willpower', 'physique', 'beauty', 'exhibitionism', 'deviancy', 'promiscuity'];

  public constructor(core: typeof maplebirch) {
    super(core, 'Breakthroughs', DEFAULT_BREAKTHROUGHS_STATE);
    this.beauty = new Beauty(this);
    this.deviancy = new Deviancy(this);
    this.exhibitionism = new Exhibitionism(this);
    this.physique = new Physique(this);
    this.promiscuity = new Promiscuity(this);
    this.willpower = new Willpower(this);
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Breakthroughs');
    this.beauty.preInit();
    this.deviancy.preInit();
    this.divineTransformations.preInit(this.core, this.beauty);
    this.exhibitionism.preInit();
    this.physique.preInit();
    this.promiscuity.preInit();

    this.core.dynamic.regStateEvent('gate', 'vanilla-plus-traits', {
      output: 'deadwood-reblooms-trait-unlocks',
      cond: () => V.Breakthroughs != null && this.traitsPending
    });

    this.core.dynamic.regStateEvent('gate', 'vanilla-plus-preserve', {
      output: 'run maplebirch.get("Breakthroughs").preserve()',
      cond: () => V.Breakthroughs != null && this.belowMinimum
    });
  }

  /** 面板显示：只读取条目自身的突破标记，全能不再代为点亮其余六条。 */
  public unlocked(trait: BreakthroughsTrait): boolean {
    return V.Breakthroughs.traits[trait] === true;
  }

  public get sadomasochist(): boolean {
    return V.feats?.currentSave?.Sadomasochist != null;
  }

  public get preserveSadomasochism(): boolean {
    return this.sadomasochist && V.Breakthroughs.attitudes.sadomasochist;
  }

  public get allMax(): boolean {
    return this.attributes.every(attribute => this[attribute].max);
  }

  public get traitsPending(): boolean {
    return this.attributes.some(attribute => this[attribute].max && !V.Breakthroughs.traits[attribute]) || (this.allMax && !V.Breakthroughs.traits.incorrigible);
  }

  public normalCeiling(attribute: BreakthroughsAttribute): number {
    const traits = (V as typeof V & { AMCTraits?: Partial<Record<BreakthroughsAttribute, number>> }).AMCTraits;
    const factor = traits?.[attribute];
    const multiplier = typeof factor === 'number' && Number.isFinite(factor) && factor > 0 ? factor : 1;
    switch (attribute) {
      case 'willpower':
        return V.willpowermax * multiplier;
      case 'physique':
        return V.physiquesize * multiplier;
      case 'beauty':
        return V.beautymax * multiplier;
      default:
        return 100;
    }
  }

  public ceiling(attribute: BreakthroughsAttribute): number {
    const ratio = attribute === 'willpower' || attribute === 'physique' || attribute === 'beauty' ? 1.25 : 1.5;
    return Math.floor(this.normalCeiling(attribute) * ratio);
  }

  public unlockTraits(): BreakthroughsTrait[] {
    const unlocked: BreakthroughsTrait[] = [];
    for (const attribute of this.attributes) {
      if (this[attribute].max && !V.Breakthroughs.traits[attribute]) {
        V.Breakthroughs.traits[attribute] = true;
        unlocked.push(attribute);
      }
    }
    if (this.allMax && !V.Breakthroughs.traits.incorrigible) {
      V.Breakthroughs.traits.incorrigible = true;
      unlocked.push('incorrigible');
      this.preserve();
    }
    return unlocked;
  }

  public minimum(attribute: BreakthroughsAttribute): number {
    if (attribute === 'beauty') return this.beauty.floor;
    if (V.Breakthroughs.traits.incorrigible) return this.ceiling(attribute);
    return 0;
  }

  public get belowMinimum(): boolean {
    return V.Breakthroughs.traits.incorrigible && this.attributes.some(attribute => V[attribute] < this.minimum(attribute));
  }

  public preserve(): void {
    if (!V.Breakthroughs.traits.incorrigible) return;
    for (const attribute of this.attributes) V[attribute] = Math.max(V[attribute], this.minimum(attribute));
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Breakthroughs: Breakthroughs;
  }
}

export default Breakthroughs;
