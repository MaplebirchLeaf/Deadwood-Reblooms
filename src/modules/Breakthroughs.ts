import Achievements from './Achievements';
import boosts from '../assets/breakthroughs/boosts.json';
import progress from '../assets/breakthroughs/progress.json';
import Module from './Module';
import type { BreakthroughsAttribute, BreakthroughsTrait } from './constants/breakthroughs';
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
  private readonly attributes = Object.keys(this.progress) as BreakthroughsAttribute[];
  public readonly beauty: Beauty;
  public readonly deviancy: Deviancy;
  public readonly divineTransformations = new DivineTransformations();
  public readonly exhibitionism: Exhibitionism;
  public readonly handGrip = new HandGrip();
  public readonly NPCDoublePenetration = new NPCDoublePenetration();
  public readonly physique: Physique;
  public readonly promiscuity: Promiscuity;
  public readonly willpower: Willpower;

  public constructor(core: typeof maplebirch) {
    super(core, 'Breakthroughs');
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
    this.deviancy.preInit();
    this.divineTransformations.preInit(this.core, this.beauty);
    this.physique.preInit();

    for (const id of this.attributes) {
      if (id === 'willpower') continue;
      this.core.dynamic.regStateEvent('gate', `${id}-unlock`, {
        output: `deadwood-reblooms-unlock "${id}"`,
        cond: () => this.qualified(id)
      });
    }

    this.core.dynamic.regStateEvent('gate', 'vanilla-plus-traits', {
      output: 'deadwood-reblooms-trait-unlocks',
      cond: () => this.canProgress && this.traitsPending
    });

    this.core.dynamic.regStateEvent('gate', 'vanilla-plus-preserve', {
      output: 'run maplebirch.get("Breakthroughs").preserve()',
      cond: () => this.canProgress && this.belowMinimum
    });
  }

  public get canProgress(): boolean {
    return V.Breakthroughs != null && !V.replayScene && !V.statFreeze && !V.frozenValues;
  }

  /** 面板显示：只读取条目自身的突破标记，全能不再代为点亮其余六条。 */
  public unlocked(trait: BreakthroughsTrait): boolean {
    return V.Breakthroughs.traits[trait] === true;
  }

  public earned(feat: string): boolean {
    return V.feats?.currentSave?.[feat] != null;
  }

  public qualified(attribute: BreakthroughsAttribute): boolean {
    return this.canProgress && !V.Breakthroughs.lock[attribute] && V[attribute] >= this.normalCeiling(attribute) && this.progress[attribute].feats.every(feat => this.earned(feat));
  }

  public get sadomasochist(): boolean {
    return this.earned('Sadomasochist');
  }

  public get preserveSadomasochism(): boolean {
    return this.sadomasochist && V.Breakthroughs.attitudes.sadomasochist;
  }

  public get allMax(): boolean {
    return this.attributes.every(id => this[id].max);
  }

  public get traitsPending(): boolean {
    return this.attributes.some(id => this[id].max && !V.Breakthroughs.traits[id]) || (this.allMax && !V.Breakthroughs.traits.incorrigible);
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
    for (const id of this.attributes) {
      if (this[id].max && !V.Breakthroughs.traits[id]) {
        V.Breakthroughs.traits[id] = true;
        unlocked.push(id);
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
    return V.Breakthroughs.traits.incorrigible && this.attributes.some(id => V[id] < this.minimum(id));
  }

  public preserve(): void {
    if (!V.Breakthroughs.traits.incorrigible) return;
    for (const id of this.attributes) V[id] = Math.max(V[id], this.minimum(id));
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Breakthroughs: Breakthroughs;
  }
}

export default Breakthroughs;
