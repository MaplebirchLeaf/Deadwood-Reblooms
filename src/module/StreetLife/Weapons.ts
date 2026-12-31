import yaml from '@/assets/StreetLife/weapons.yaml';
import type StreetLife from '../StreetLife';

interface Box {
  name: [string, string];
  count: number;
  cost: number;
  icon: string;
}

interface Gun {
  ammo: string;
  damage: number;
  damage_percent: number;
  shots: number;
  crime: number;
}

const { guns, melee, ammo } = maplebirch.yaml.load(yaml) as { guns: Record<string, Gun>; melee: Record<string, number>; ammo: Record<string, Box> };

export default class Weapons {
  public readonly guns = guns;
  public readonly melee = melee;
  public readonly ammo = ammo;

  public constructor(private readonly street: StreetLife) {}

  public held(hand: 'left' | 'right') {
    if (hand === 'left' && !this.street.core.get('Equipment')) return;
    const item = V.worn[hand === 'right' ? 'handheld' : 'handheld_left'];
    if (!item?.index || item.integrity <= 0) return;
    const weapon = setup.clothes.handheld[item.index];
    if (weapon?.name === item.name && weapon.type.includes('weapon')) return weapon;
  }

  public get armed(): boolean {
    return !!(this.held('right') || this.held('left'));
  }

  private target(hand: 'left' | 'right') {
    if (V.combat !== 1 || V.enemytype !== 'man' || V.enemyhealth <= 0 || V.consensual !== 0 || V.finish === 1) return;
    if (V.possessed || V.nextPassage || V.nextPassageCheck || V[`${hand}arm`] !== 0) return;
    if (V.position === 'stalk' || V.gloryhole || V.punishmentposition === 'gloryhole' || V.walltype === 'front') return;
    if (V.orgasmdown > 0 || V.dissociation >= 2 || V.trance > 0 || V.panicparalysis > 0 || V.panicviolence > 0 || (V.pain >= 100 && V.willpowerpain === 0)) return;
    const index = V[`${hand}target`];
    if (!Number.isInteger(index) || index < 0 || (V.fightTargets && !V.fightTargets.includes(index))) return;
    const npc = V.NPCList[index];
    if (npc?.active !== 'active' || npc.stance === 'defeated' || (V.enemyno >= 2 && npc.health <= 0)) return;

    return { index, npc };
  }

  public quick(hand: 'left' | 'right', take = false) {
    const carry = this.street.core.get('Equipment')?.carry;
    if (!carry || !this.target(hand)) return;
    const slot = hand === 'right' ? 'handheld' : 'handheld_left';
    return carry.quick(slot, take);
  }

  public attack(hand: 'left' | 'right') {
    const weapon = this.held(hand);
    if (!weapon || (weapon.holdPosition === 'idle_both' && (hand !== 'right' || V.leftarm !== 0 || V.worn.handheld_left?.index))) return;
    const target = this.target(hand);
    if (!target) return;
    const { index, npc } = target;
    const gun = guns[weapon.variable];
    const undead = npc.fullDescription === 'Ivory Wraith' || ['deadwood_reblooms_ship_undead', 'deadwood_reblooms_harbour_ghost', 'deadwood_reblooms_coin_guard'].includes(npc.per ?? '');
    if (!gun) {
      const power = this.melee[weapon.variable];
      const moor = this.street.core.get('MoreTransformations')?.vampire.moor;
      const hunt = moor?.hunting;
      if (power || weapon.variable === 'street_stunner') return { weapon, index, npc, power, blessed: !!power && hunt && moor.blessed(hand), crime: undead || hunt ? 0 : power ? 100 : 50 };
      return;
    }
    const rounds = V.StreetLife.ammo[gun.ammo];
    if (!(rounds > 0)) return;
    const shots = Math.min(gun.shots, rounds);
    const aim = Math.clamp(0.6 + Math.clamp((V.stat_shoot + V.StreetLife.shooting) / 1000, 0, 1) * 0.4 - Math.clamp(V.pain / 100, 0, 1) * 0.1, 0.6, 1);
    const den = npc.role === 'cultist' && T.denHuman && T.denCase?.id === 'ritual';
    const breach = npc.role === 'cultist' && /^Deadwood Reblooms Temple Virgo (Tower|Kiln) (Ward|Core)$/.test(V.passage);
    // 领祷者与祭坛后的面具人抗枪击。普通看守只免去这场战斗的开枪罪行。
    const dracula = npc.per === 'deadwood_reblooms_count' || npc.per === 'deadwood_reblooms_impaler';
    const warded = dracula || breach || (den && (index === 0 || T.denAltar));
    return { weapon, index, npc, gun, rounds, shots, aim: warded ? aim / 4 : aim, crime: undead || den || breach ? 0 : gun.crime };
  }

  public afford(cost: number): boolean {
    return V.money >= this.street.price(cost, 'clothes');
  }

  public restock(id: string): void {
    const box = this.ammo[id];
    if (!this.street.available || !this.afford(box.cost)) return;
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<money -${box.cost} 'clothes' \`{cashOnly:true}\`>>`);
    V.StreetLife.ammo[id] += box.count;
  }
}
