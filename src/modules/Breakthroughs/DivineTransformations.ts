import type { BreakthroughsState } from '../constants/breakthroughs';
import type Beauty from './Beauty';

export type DivineEncounter = 'Default' | 'Struggle' | 'Tentacle';

interface StruggleEnemy {
  health: number;
  satisfied: number;
}

interface Tentacle {
  tentaclehealth: number;
  tentaclehealthstart: number;
  shaft: string;
}

class DivineTransformations {
  private static readonly ATTRIBUTE_MULTIPLIER = 1.1;
  private static readonly ATTRIBUTE_BONUS = 0.1;

  private get state(): BreakthroughsState['divine_transformations'] | undefined {
    return V.Breakthroughs?.divine_transformations;
  }

  public get angel(): boolean {
    return Number(V.angel) >= 6;
  }

  public get fallenAngel(): boolean {
    return Number(V.fallenangel) >= 4;
  }

  public get arousalLimit(): number {
    return this.fallenAngel && V.Breakthroughs.attitudes.iron_will && V.combat !== 1 && !V.masturbating && !V.sexRitual ? V.arousalmax - 1 : V.arousalmax;
  }

  public get demon(): boolean {
    return Number(V.demon) >= 6;
  }

  public get trinity(): boolean {
    return this.state?.trinity === true;
  }

  public get canContact(): boolean {
    const contacts = this.state?.prayer;
    return (
      !this.trinity &&
      this.fallenAngel &&
      V.worn?.neck?.name === 'dark pendant' &&
      V.settings?.transformDivineEnabled === true &&
      Weather.solarEclipse === true &&
      !!contacts?.holy &&
      !!contacts.stone &&
      !!contacts.dark
    );
  }

  // 三种完整神圣转化各强化与其内核最贴近的一项数值，不改变原始成长值。
  public skillValue(skill: string, value: number): number {
    if ((skill === 'physique' && this.angel) || (skill === 'willpower' && this.fallenAngel)) return Math.floor(value * DivineTransformations.ATTRIBUTE_MULTIPLIER);
    return value;
  }

  public beautyCeiling(value: number): number {
    return this.demon ? value + Math.floor(value * DivineTransformations.ATTRIBUTE_BONUS) : value;
  }

  public fluidChange(value: number): number {
    return this.demon && V.combat === 1 && value < 0 ? 0 : value;
  }

  private damage(fixed: number, rate: number, maximum: unknown): number {
    return fixed + Math.floor(Math.max(0, Number(maximum) || 0) * rate);
  }

  private get struggleEnemies(): StruggleEnemy[] {
    return Object.values((V.struggle?.enemy ?? {}) as Record<string, StruggleEnemy>);
  }

  private get tentacles(): Tentacle[] {
    return Object.values((V.tentacles ?? {}) as Record<string, Tentacle>);
  }

  // 原版放逐的双手与满纯洁倍率在 passage 内结算，这里只提供每层的固定值与比例值。
  public banishDamage(maximum: unknown): number {
    return this.damage(10, 0.1, maximum);
  }

  public update(): void {
    const state = this.state;
    if (!state) return;
    if (this.demon && V.combat === 1) {
      if (V.player?.penisExist) V.semen_amount = Number(V.semen_volume) || 0;
      if (Number(V.lactating) >= 1) V.milk_amount = Number(V.milk_volume) || 0;
    }
    const limit = this.arousalLimit;
    if (limit < V.arousalmax) V.arousal = Math.min(V.arousal, limit);
    if (V.combat !== 1) state.expunge_used = false;
  }

  public canExpunge(encounter: DivineEncounter): boolean {
    if (!this.fallenAngel || V.combat !== 1 || this.state?.expunge_used || V.mouthuse || V.possessed || V.nextPassage || V.nextPassageCheck) return false;
    if (encounter === 'Default') return V.enemytype !== 'man' && Number(V.enemyhealth) > 0;
    if (encounter === 'Struggle') return this.struggleEnemies.some(enemy => Number(enemy.health) > 0 && Number(enemy.satisfied) < 1);
    return this.tentacles.some(tentacle => Number(tentacle.tentaclehealth) > 0 && tentacle.shaft !== 'finished');
  }

  // “清除”承袭原版堕天使以体内空洞抹除异物的表现，每场遭遇只能发动一次。
  public expunge(encounter: DivineEncounter): boolean | number[] {
    const state = this.state;
    if (!state || !this.canExpunge(encounter)) return false;
    const duties = maplebirch.get('Temple')?.duties;
    let tentacleHits: number[] | undefined;

    if (encounter === 'Default') {
      const health = Number(V.enemyhealth);
      const remaining = Math.max(0, health - this.damage(5, 0.05, V.enemyhealthmax));
      const damage = health - remaining;
      const target =
        duties?.trained && (V.enemytype === 'beast' || V.enemytype === 'plant')
          ? (V.NPCList.find((npc: { active?: string; stance?: string }) => npc.active === 'active' && npc.stance !== 'defeated') ?? V.NPCList[0])
          : undefined;
      V.enemyhealth = Math.max(0, remaining - ((duties?.exorcismDamage(target, damage) ?? damage) - damage));
    } else if (encounter === 'Struggle') {
      for (const enemy of this.struggleEnemies) {
        const health = Number(enemy.health);
        if (health > 0 && Number(enemy.satisfied) < 1) {
          const remaining = Math.max(0, health - this.damage(1, 0.05, health));
          const damage = health - remaining;
          enemy.health = Math.max(0, remaining - ((duties?.exorcismDamage(enemy, damage) ?? damage) - damage));
        }
      }
    } else {
      for (const tentacle of this.tentacles) {
        const health = Number(tentacle.tentaclehealth);
        if (health > 0 && tentacle.shaft !== 'finished') {
          const remaining = Math.max(0, health - this.damage(5, 0.05, tentacle.tentaclehealthstart));
          const damage = health - remaining;
          const bonus = (duties?.exorcismDamage(tentacle, damage) ?? damage) - damage;
          tentacle.tentaclehealth = Math.max(0, remaining - bonus);
          // 只为驱邪命中记账，仍交给原版 widget 汇总清除后的实际扣血。
          if (bonus > 0) (tentacleHits ??= []).push(health - tentacle.tentaclehealth);
        }
      }
    }

    state.expunge_used = true;
    return tentacleHits ?? true;
  }

  public preInit(core: typeof maplebirch, beauty: Beauty): void {
    // 先同步转化数值与战斗体液，再让可能输出文本的状态事件接管页面。
    core.dynamic.regStateEvent('gate', 'divine-transformations', {
      priority: 100,
      cond: () => V.Breakthroughs != null,
      action: () => {
        beauty.change();
        this.update();
      }
    });
  }
}

export default DivineTransformations;
