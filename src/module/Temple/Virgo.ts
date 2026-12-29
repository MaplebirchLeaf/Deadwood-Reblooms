import type Temple from '../Temple';
import Spear from './Spear';

interface Tendril {
  shaft: string;
  tentaclehealth: number;
  tentaclehealthstart: number;
}

export default class Virgo {
  public readonly spear = new Spear();

  public constructor(private readonly temple: Temple) {}

  public get sealed(): boolean {
    return V.Temple?.virgo === 'sealed' && !V.alternateCharacter && !V.frozenValues && !V.statFreeze && !V.replayScene;
  }

  public get eligible(): boolean {
    return !V.alternateCharacter && (V.spear_vessel === 'held' || (V.spear_vessel === 'temple' && V.temple_rank === 'priest' && V.Temple.duties.rewards.includes('ritual')));
  }

  public get sworn(): boolean {
    return this.eligible && V.Temple.virgo !== 'sealed' && (V.spear_vessel === 'held' || !!V.Temple.virgo);
  }

  public get kiln(): boolean {
    return !!V.avery_fate && !V.foresthunt && this.sworn && !!this.spear.hand && this.temple.duties.available && this.temple.duties.watchDay !== undefined;
  }

  public get hand(): 'left' | 'right' | undefined {
    if (!V.passage.startsWith('Deadwood Reblooms Temple Virgo ') || !V.combat || !this.sworn) return;
    const hand = this.spear.hand;
    if (hand && V[hand + 'arm'] === 0) return hand;
  }

  private get living(): Tendril[] {
    return Object.values<Tendril>(V.tentacles).filter(t => t.tentaclehealth > 0 && t.shaft !== 'finished');
  }

  public get steadfast(): boolean {
    return currentSkillValue('willpower') >= 700 || !!(maplebirch.get('Breakthroughs') && V.Breakthroughs.traits.willpower);
  }

  public strike(): number {
    const exorcism = this.temple.duties.exorcism;
    const strong = currentSkillValue('physique') >= 8000 || (maplebirch.get('Breakthroughs') && V.Breakthroughs.traits.physique);
    if (V.enemytype === 'man') return (exorcism.active ? 96 : 7) + (strong ? 8 : 0);
    const target = this.living.sort((a, b) => a.tentaclehealth - b.tentaclehealth)[0];
    if (!target) return 0;
    const damage = Math.min(target.tentaclehealth, exorcism.damage(target, (exorcism.active ? 17 : 3) + (strong ? 3 : 0)));
    target.tentaclehealth -= damage;
    return damage;
  }

  public mend(core = false): 'sealed' | 'regrow' | undefined {
    const trained = this.temple.duties.exorcism.active;
    if (!core && !trained && !this.sealed) return;
    const wound = this.living.find(t => t.tentaclehealth < t.tentaclehealthstart);
    if (!wound) return;
    if (this.sealed) return 'sealed';
    if (core && (trained || this.interference)) return;
    wound.tentaclehealth = Math.min(wound.tentaclehealthstart, wound.tentaclehealth + (core ? 8 : 1));
    return 'regrow';
  }

  public rend(): void {
    for (const arm of this.living) arm.tentaclehealth = Math.max(1, arm.tentaclehealth - 6);
  }

  public get interference(): boolean {
    return V.turnCount === 3 && V.passage.endsWith(' Core') && V.Temple.necklace.returned_once;
  }
}
