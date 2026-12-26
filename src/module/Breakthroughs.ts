import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Breakthroughs.yaml';
import progress from '@/assets/Breakthroughs/progress.json';
import Achievements from './Breakthroughs/Achievements';
import Debug from './DeadwoodReblooms/Debug';
import Beauty from './Breakthroughs/Beauty';
import Mirrors from './Breakthroughs/Mirrors';
import Trinity from './Breakthroughs/Trinity';
import Exhibitionism from './Breakthroughs/Exhibitionism';
import Physique from './Breakthroughs/Physique';
import Promiscuity from './Breakthroughs/Promiscuity';
import Willpower from './Breakthroughs/Willpower';

export type Attribute = keyof typeof progress;
export type Trait = Attribute | 'incorrigible';

export default class Breakthroughs implements Module {
  public readonly progress = progress;
  public readonly attributes = Object.keys(this.progress) as Attribute[];
  public readonly beauty = new Beauty(this);
  public readonly mirrors = new Mirrors(this);
  public readonly trinity = new Trinity(this);
  public readonly exhibitionism = new Exhibitionism();
  public readonly physique = new Physique();
  public readonly promiscuity = new Promiscuity(this);
  public readonly willpower = new Willpower(this);

  public constructor(public readonly core: typeof maplebirch) {}

  public preInit(): void {
    const defaults = this.core.yaml.load(yaml) as typeof V.Breakthroughs;
    this.core.on(':variable', () => this.core.utils.fill(V, { Breakthroughs: defaults }));
    Achievements(this);
    this.core.get('DeadwoodReblooms')!.debug.register('Breakthroughs', {
      title: ['Attribute breakthroughs', '属性突破'],
      traits: "<<deadwood-reblooms-debug-breakthroughs 'all'>>",
      tests: [
        ['Travel through mirrors', '诡异镜子穿梭', "<<deadwood-reblooms-debug-breakthroughs 'mirror'>>"],
        ['Combat with all traits', '全特质战斗', "<<deadwood-reblooms-debug-breakthroughs 'combat'>>"]
      ]
    });
    this.mirrors.preInit();
    this.core.dynamic.State.add('gate', 'deadwood-reblooms-trinity', {
      priority: 100,
      cond: () => V.Breakthroughs != null,
      action: () => this.trinity.update()
    });

    for (const id of this.attributes) {
      if (id === 'willpower') continue;
      this.core.dynamic.State.add('gate', `${id}-unlock`, {
        output: `deadwood-reblooms-breakthrough-unlock "${id}"`,
        cond: () => this.qualified(id)
      });
    }

    for (const id of [...this.attributes, 'incorrigible'] as const) {
      this.core.dynamic.State.add('gate', `deadwood-reblooms-trait-${id}`, {
        cond: () => this.canProgress && !V.Breakthroughs.traits[id] && this.atLimit(id),
        output: `deadwood-reblooms-breakthrough-trait "${id}"`
      });
    }

    const preserve = {
      cond: () => this.canProgress && V.Breakthroughs.traits.incorrigible,
      action: () => {
        for (const id of this.attributes) V[id] = this.ceiling(id);
      }
    };
    this.core.dynamic.State.add('gate', 'deadwood-reblooms-breakthroughs-preserve', preserve);
    this.core.dynamic.Time.add('onDay', 'deadwood-reblooms-breakthroughs-preserve', { ...preserve, exact: true });
  }

  public preview(scene: 'mirror' | 'combat' | 'all'): void {
    Debug.stop();
    if (scene === 'all') return;
    const mirror = scene === 'mirror';
    const keys = ['Breakthroughs', 'arousal', 'stress', 'control', 'trauma', 'pain', 'hallucinogen', ...this.attributes];
    if (mirror) keys.push('tentnorth', 'tenteast', 'tentportalnorth', 'tentportaleast', 'tentacleEntrance');
    else keys.push('masochism', 'sadism', 'masochism_level', 'sadism_level', 'specialTransform', 'angel', 'fallenangel', 'demon', 'angelbuild', 'fallenbuild', 'demonbuild', 'transformationParts');
    const before = clone(Object.fromEntries(keys.filter(key => Object.hasOwn(V, key)).map(key => [key, V[key]])));
    const passages = mirror ? /^(?:Deadwood Reblooms Deviancy Mirror |Tentacle |Passout Tentacle World )/ : /^(?:Deadwood Reblooms Breakthrough Combat|The Pod(?: Finish)?)$/;
    Debug.start('Breakthroughs', passages, () => {
      if (!mirror && V.combat) this.core.SugarCube.Wikifier.wikifyEval('<<endcombat>>');
      for (const key of keys) if (!Object.hasOwn(before, key)) delete V[key];
      Object.assign(V, before);
    });
  }

  public get canProgress(): boolean {
    return V.Breakthroughs != null && !V.replayScene && !V.statFreeze && !V.frozenValues && !Debug.testing('Breakthroughs');
  }

  public qualified(attribute: Attribute): boolean {
    return this.canProgress && !V.Breakthroughs.lock[attribute] && V[attribute] >= this.normalCeiling(attribute) && this.progress[attribute].feats.every(feat => V.feats.currentSave[feat] != null);
  }

  public get sadomasochist(): boolean {
    return !!V.feats.currentSave.Sadomasochist || (V.masochism_level >= 4 && V.sadism_level >= 4);
  }

  /** 五级行动在原版封顶后每四次增长一点。各场景自行判断行动是否成立。 */
  public advance(id: 'deviancy' | 'promiscuity' | 'exhibitionism'): void {
    if (!this.canProgress || !V.Breakthroughs.lock[id] || V[id] < this.normalCeiling(id) || V[id] >= this.ceiling(id)) return;
    const progress = V.Breakthroughs[id];
    if (++progress.level_five === 4) {
      progress.level_five = 0;
      V[id] = this.clamp(id, 1);
    }
  }

  public limit(id: Attribute): number {
    return V.Breakthroughs.lock[id] ? this.ceiling(id) : this.normalCeiling(id);
  }

  public clamp(id: Attribute, amount = 0): number {
    const { traits } = V.Breakthroughs;
    if (traits.incorrigible) return this.ceiling(id);
    const floor = id === 'beauty' && traits.beauty ? this.normalCeiling(id) : 0;
    return Math.clamp(V[id] + amount, floor, this.limit(id));
  }

  public atLimit(id: Trait): boolean {
    if (id === 'incorrigible') return this.attributes.every(attribute => this.atLimit(attribute));
    return V.Breakthroughs.lock[id] && V[id] >= this.ceiling(id);
  }

  public normalCeiling(attribute: Attribute): number {
    const multiplier = V.AMCTraits?.[attribute] ?? 1;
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

  public ceiling(attribute: Attribute): number {
    const ratio = attribute === 'willpower' || attribute === 'physique' || attribute === 'beauty' ? 1.25 : 1.5;
    return Math.floor(this.normalCeiling(attribute) * ratio);
  }
}
