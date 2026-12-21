import type { NPCBase } from '@scml-dol-maplebirch/types';
import type Breakthroughs from '../Breakthroughs';
import { activeNPC } from './Promiscuity/Target';

export default class Beauty {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public readonly companion = 'deadwood-reblooms-charmed';

  public get canCharm(): boolean {
    if (!V.Breakthroughs.traits.beauty || V.per_npc[this.companion]) return false;
    if (V.combat !== 1 || V.finish === 1 || V.enemytype !== 'man' || V.enemyno < 2 || V.consensual || V.fightTargets || V.position === 'stalk' || V.gloryhole) return false;
    if (V.mouthuse || V.combat_silenced || V.underwater || V.possessed || V.worn.face.type.includes('gag')) return false;
    return !!this.opponent(V.mouthtarget);
  }

  public get chance(): number {
    const beauty = currentSkillValue('beauty') / this.breakthroughs.normalCeiling('beauty');
    const seduction = currentSkillValue('seductionskill') / 25;
    const arousal = 30 * (V.enemyarousal / V.enemyarousalmax);
    return Math.clamp(Math.round(20 + 60 * (beauty - 1) + seduction + arousal + V.enemytrust - V.enemyanger / 10), 5, 95);
  }

  public opponent(index: number) {
    const npc = activeNPC(index);
    if (npc?.type === 'human' && npc.role === 'normal' && npc.monster !== 'monster' && npc.health > 0 && !npc.per && !npc.nam && !V.npcrow.includes(index)) return npc;
  }

  public damage(npc: NPCBase, health: number): number {
    return Math.round((npc.healthmax + health) / 50) + Math.floor(npc.skills.athletics / 200);
  }
}
