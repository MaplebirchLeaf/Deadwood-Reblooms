import type { TempleGuest } from '../constants/temple/duties';

interface ExorcismTarget {
  health?: number;
  tentaclehealth?: number;
  type?: string;
  fullDesc?: string;
  per?: string;
  fullDescription?: string;
}

const tentacleTypes = ['tentacle', 'vine', 'root', 'shoot', 'tendril'];
const nonhumanSpecies = ['bull', 'centaur', 'harpy', 'plant'];
const undead = ['deadwood_harbour_ghost', 'deadwood_ship_undead', 'deadwood_coin_guard'];

export default class Duties {
  public get canOrdain(): boolean {
    return V.temple_rank === 'monk' && V.spear_vessel === 'temple' && V.grace >= 100 && V.Temple.duties.rewards.includes('ritual');
  }

  public get watchDay(): number | undefined {
    if (Time.dayState === 'dusk' || Time.dayState === 'night') return Math.floor(Time.date.timeStamp / 86400) - Number(Time.hour < 12);
  }

  private get sydneyAvailable(): boolean {
    const sydney = C.npc.Sydney;
    return sydney.init === 1 && sydney.state === 'active' && V.daily.sydney.punish !== 1 && !maplebirch.get('Romance')?.robin.temple.state.punish?.joint;
  }

  public get sydneyOnDuty(): boolean {
    return V.sydney?.rank === 'priest' && T.sydney_location === 'temple' && this.sydneyAvailable;
  }

  public get sydneyConfessionShift(): boolean {
    return Time.weekDay === 7 && Time.hour >= 13 && Time.hour < 17 && V.sydney_templeWork === 'pray' && !V.replayScene && !V.statFreeze && this.sydneyOnDuty;
  }

  public present(name: TempleGuest): boolean {
    if (name === 'Robin') {
      const robin = maplebirch.get('Romance')?.robin.temple;
      return !!robin?.available && robin.rank === 'monk' && !robin.state.punish && window.getRobinLocation() === 'temple';
    }
    if (!this.sydneyAvailable || !['monk', 'priest'].includes(V.sydney?.rank)) return false;
    window.sydneySchedule?.();
    return T.sydney_location === 'temple' && !['mass', 'confess', 'anguish', 'sleep'].includes(V.sydney_templeWork);
  }

  public ordain(): boolean {
    const duties = V.Temple.duties;
    if (!duties.ordination_recommended || !this.canOrdain || Time.dayState === 'night') return false;
    V.temple_rank = 'priest';
    duties.ordination_recommended = false;
    duties.feedback = 'ordination';
    return true;
  }

  public get sydneyReady(): boolean {
    return V.temple_rank === 'priest' && V.sydney?.rank === 'monk' && V.Temple.duties.sydney_trained && this.present('Sydney');
  }

  public get trained(): boolean {
    return (V.Temple?.duties.field_training_day ?? -1) >= 0 || Boolean(V.Temple?.duties.rewards?.includes('roots'));
  }

  public exorcismDamage(target: ExorcismTarget | null | undefined, damage: number): number {
    if (!(damage > 0) || !target || !this.trained || V.combat !== 1 || V.possessed || V.statFreeze || V.frozenValues || V.replayScene) return damage;
    // 依据实际目标而非战斗类别，排除机器触手与伪装成人形的普通人。
    if (typeof target.tentaclehealth === 'number') {
      return tentacleTypes.includes(target.type ?? '') && !target.fullDesc?.includes('metal') ? damage * 1.2 : damage;
    }
    if (V.enemytype === 'struggle') {
      const enemies = V.struggle?.enemy;
      if (enemies) {
        for (const key in enemies) {
          if (Object.prototype.hasOwnProperty.call(enemies, key) && enemies[key as keyof typeof enemies] === target) return damage * 1.2;
        }
      }
    } else if (V.enemytype === 'man' || V.enemytype === 'beast' || V.enemytype === 'plant') {
      const species = String(target.type ?? '').replace(/(boy|girl)$/, '');
      if (
        V.BeastList?.includes(species) ||
        nonhumanSpecies.includes(species) ||
        undead.includes(target.per ?? '') ||
        target.fullDescription === 'Ivory Wraith' ||
        (V.abomination === 1 && target === V.NPCList[0])
      )
        return damage * 1.2;
    }
    return damage;
  }
}
