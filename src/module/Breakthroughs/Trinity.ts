import type Breakthroughs from '../Breakthroughs';

export type TrinityEncounter = 'Default' | 'Struggle' | 'Tentacle';

interface StruggleEnemy {
  health: number;
  satisfied: number;
}

interface Tentacle {
  tentaclehealth: number;
  tentaclehealthstart: number;
  shaft: string;
}

export default class Trinity {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public get active(): boolean {
    return V.settings.transformDivineEnabled && V.Breakthroughs.trinity.unlocked;
  }

  public get arousalLimit(): number {
    return V.fallenangel >= 4 && V.Breakthroughs.attitudes.iron_will && V.combat !== 1 && !V.masturbating && !V.sexRitual ? V.arousalmax - 1 : V.arousalmax;
  }

  public get canContact(): boolean {
    const { unlocked, prayer } = V.Breakthroughs.trinity;
    return (
      this.breakthroughs.canProgress &&
      !unlocked &&
      V.fallenangel >= 4 &&
      V.worn.neck.name === 'dark pendant' &&
      V.settings.transformDivineEnabled &&
      Weather.solarEclipse &&
      prayer.holy &&
      prayer.stone &&
      prayer.dark
    );
  }

  public skillValue(skill: string, value: number, types?: { good: string[] }): number {
    const boosted = (skill === 'physique' && V.angel >= 6) || (skill === 'willpower' && V.fallenangel >= 4) || (skill === 'beauty' && V.demon >= 6);
    if (!boosted) return value;
    if (skill === 'physique') types?.good.pushUnique(lanSwitch('Angel', '天使'));
    else if (skill === 'willpower') types?.good.pushUnique(lanSwitch('Fallen Angel', '堕天使'));
    else types?.good.pushUnique(lanSwitch('Demon', '恶魔'));
    return Math.floor(value * 1.1);
  }

  public fluidChange(amount: number): number {
    return V.demon >= 6 && V.combat === 1 && amount < 0 ? 0 : amount;
  }

  public update(): void {
    if (V.demon >= 6 && V.combat === 1) {
      if (V.player.penisExist) V.semen_amount = V.semen_volume;
      if (V.lactating >= 1) V.milk_amount = V.milk_volume;
    }
    const limit = this.arousalLimit;
    if (limit < V.arousalmax) V.arousal = Math.min(V.arousal, limit);
  }

  public canExpunge(encounter: TrinityEncounter): boolean {
    if (V.fallenangel < 4 || V.combat !== 1 || V.Breakthroughs.trinity.expunge_used || V.mouthuse || V.possessed || V.nextPassage || V.nextPassageCheck) return false;
    if (encounter === 'Default') return V.enemytype !== 'man' && V.enemyhealth > 0;
    if (encounter === 'Struggle') return Object.values<StruggleEnemy>(V.struggle.enemy).some(enemy => enemy.health > 0 && enemy.satisfied < 1);
    return Object.values<Tentacle>(V.tentacles).some(tentacle => tentacle.tentaclehealth > 0 && tentacle.shaft !== 'finished');
  }

  public expunge(encounter: TrinityEncounter): boolean {
    if (!this.canExpunge(encounter)) return false;
    if (encounter === 'Default') {
      V.enemyhealth = Math.max(0, V.enemyhealth - (5 + Math.floor(V.enemyhealthmax * 0.05)));
    } else if (encounter === 'Struggle') {
      for (const enemy of Object.values<StruggleEnemy>(V.struggle.enemy)) {
        const health = enemy.health;
        if (health > 0 && enemy.satisfied < 1) enemy.health = Math.max(0, health - (1 + Math.floor(health * 0.05)));
      }
    } else {
      for (const tentacle of Object.values<Tentacle>(V.tentacles)) {
        const health = tentacle.tentaclehealth;
        if (health > 0 && tentacle.shaft !== 'finished') {
          tentacle.tentaclehealth = Math.max(0, health - (5 + Math.floor(tentacle.tentaclehealthstart * 0.05)));
        }
      }
    }

    V.Breakthroughs.trinity.expunge_used = true;
    return true;
  }
}
