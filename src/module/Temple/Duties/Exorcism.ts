interface Target {
  tentaclehealth?: number;
  type?: string;
  fullDesc?: string;
  fullDescription?: string;
}

const tentacleTypes = ['tentacle', 'vine', 'root', 'shoot', 'tendril'];
const nonhumanSpecies = ['bull', 'centaur', 'harpy', 'plant'];

export default class Exorcism {
  public get active(): boolean {
    if (V.combat !== 1 || V.possessed || V.statFreeze || V.frozenValues || V.replayScene) return false;
    const { field_training_day, rewards } = V.Temple.duties;
    return field_training_day >= 0 || rewards.includes('roots');
  }

  public damage(target: Target, amount: number): number {
    if (!target || amount <= 0 || !this.active) return amount;
    if (typeof target.tentaclehealth === 'number') {
      return tentacleTypes.includes(target.type ?? '') && !target.fullDesc?.includes('metal') ? amount * 1.2 : amount;
    }
    if (V.enemytype === 'struggle') return Object.values(V.struggle.enemy).includes(target) ? amount * 1.2 : amount;
    if (!['man', 'beast', 'plant'].includes(V.enemytype)) return amount;
    const species = String(target.type ?? '').replace(/(boy|girl)$/, '');
    return V.BeastList?.includes(species) || nonhumanSpecies.includes(species) || target.fullDescription === 'Ivory Wraith' || (V.abomination === 1 && target === V.NPCList[0]) ? amount * 1.2 : amount;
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
