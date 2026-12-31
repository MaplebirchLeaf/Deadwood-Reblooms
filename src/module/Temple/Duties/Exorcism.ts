interface Target {
  per?: string;
  role?: string;
  tentaclehealth?: number;
  type?: string;
  fullDesc?: string;
  fullDescription?: string;
}

const tentacleTypes = ['tentacle', 'vine', 'root', 'shoot', 'tendril'];
const nonhumanSpecies = ['bull', 'centaur', 'harpy', 'plant'];
const ghosts = new Set(['deadwood_reblooms_harbour_ghost', 'deadwood_reblooms_ship_undead', 'deadwood_reblooms_coin_guard']);

export default class Exorcism {
  public get trained(): boolean {
    return V.Temple.duties.rewards.includes('roots');
  }

  public get active(): boolean {
    return V.combat === 1 && !V.possessed && !V.statFreeze && !V.frozenValues && !V.replayScene && this.trained;
  }

  public organic(target: Target): boolean {
    return tentacleTypes.includes(target.type ?? '') && !target.fullDesc?.includes('metal');
  }

  public damage(target: Target, amount: number, thrust = false): number {
    if (!target || amount <= 0 || (!this.active && !thrust)) return amount;
    const sealed = maplebirch.get('Temple')!.virgo.sealed;
    const multiplier = sealed ? (thrust ? 2 : 1.6) : 1.2;
    if (typeof target.tentaclehealth === 'number') return this.organic(target) ? amount * multiplier : amount;
    if (V.enemytype === 'struggle') return Object.values(V.struggle.enemy).includes(target) ? amount * 1.2 : amount;
    if (!['man', 'beast', 'plant'].includes(V.enemytype)) return amount;
    if (sealed && thrust && target.role === 'cultist') return amount * 2;
    if (ghosts.has(target.per ?? '') || target.fullDescription === 'Ivory Wraith' || (V.abomination === 1 && target === V.NPCList[0])) return amount * multiplier;
    const species = String(target.type ?? '').replace(/(boy|girl)$/, '');
    return this.trained && (V.BeastList?.includes(species) || nonhumanSpecies.includes(species)) ? amount * 1.2 : amount;
  }

  // 只预扣各自的加成，原版仍用原伤害分摊、击倒并扣除溢出。
  public splash(): number {
    const share = T.thedamage / (V.fightTargets?.length ?? V.enemyno);
    let extra = 0;
    for (let i = 0; i < V.enemynomax; i++) {
      const npc = V.NPCList[i];
      if (npc.active !== 'active' || npc.stance === 'defeated' || (V.fightTargets && !V.fightTargets.includes(i))) continue;
      const bonus = this.damage(npc, share) - share;
      npc.health -= bonus;
      extra += bonus;
    }
    return extra;
  }
}
