import type Temple from '../Temple';

interface Tendril {
  shaft: string;
  tentaclehealth: number;
  tentaclehealthstart: number;
}

export default class Virgo {
  public constructor(private readonly temple: Temple) {}

  public get sealed(): boolean {
    return V.Temple?.virgo === 'sealed' && !V.alternateCharacter && !V.frozenValues && !V.statFreeze && !V.replayScene;
  }

  public get eligible(): boolean {
    return V.temple_rank === 'priest' && V.spear_vessel === 'temple' && V.Temple.duties.rewards.includes('ritual') && this.temple.duties.exorcism.trained && !V.alternateCharacter;
  }

  public get sworn(): boolean {
    return (V.Temple.virgo === 'watch' || V.Temple.virgo === 'keeper') && this.eligible;
  }

  public get hand(): 'left' | 'right' | undefined {
    if (!['Deadwood Reblooms Temple Virgo Kiln Combat', 'Deadwood Reblooms Temple Virgo Dream Combat'].includes(V.passage) || !this.sworn || !this.temple.duties.exorcism.active) return;
    if (V.rightarm === 0) return 'right';
    if (V.leftarm === 0) return 'left';
  }

  private get living(): Tendril[] {
    return Object.values<Tendril>(V.tentacles).filter(t => t.tentaclehealth > 0 && t.shaft !== 'finished');
  }

  public strike(): number {
    const target = this.living.sort((a, b) => a.tentaclehealth - b.tentaclehealth)[0];
    if (!target) return 0;
    const damage = Math.min(target.tentaclehealth, this.temple.duties.exorcism.damage(target, 8));
    target.tentaclehealth -= damage;
    return damage;
  }

  public mend(): 'sealed' | 'regrow' | undefined {
    if (!this.temple.duties.exorcism.active) return;
    const wound = this.living.find(t => t.tentaclehealthstart - t.tentaclehealth >= 1);
    if (!wound) return;
    if (this.sealed) return 'sealed';
    wound.tentaclehealth++;
    return 'regrow';
  }
}
