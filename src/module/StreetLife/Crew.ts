import yaml from '@/assets/StreetLife/crew.yaml';
import type StreetLife from '../StreetLife';

type Role = 'scout' | 'carrier' | '';
interface Recruit {
  scout: number;
  carrier: number;
  cut: number;
  growth: number;
}

const recruits = Object.entries(maplebirch.yaml.load(yaml) as Record<string, Recruit>).map(([id, terms]) => ({ id, key: 'deadwood-reblooms:street:' + id, ...terms }));
const partners = 'deadwood-reblooms:partners';

export default class Crew {
  public constructor(private readonly street: StreetLife) {}

  public introduce(): void {
    const newcomers = recruits.filter(({ key }) => !V.per_npc[key]);
    if (!newcomers.length) return;
    const introductions = newcomers.map(({ key }, slot) => `<<generateNPC ${slot + 1} 'a'>><<set $NPCList[${slot}].name_known to 1>><<saveNPC ${slot} '${key}'>>`);
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<endevent>>${introductions.join('')}<<endevent>>`);
    for (const { key, scout, carrier } of newcomers) Object.assign(V.per_npc[key].skills, { security: scout, athletics: carrier });
  }

  public get members() {
    return recruits.flatMap(({ id, key, cut, growth }) => {
      const npc = V.per_npc[key];
      if (!npc) return [];
      const role: Role = npc.street_role ?? '';
      const memory = this.street.core.npc.memory('per:' + key);
      const held = memory.recent('deadwood-reblooms:custody', TimeConstants.secondsPerDay);
      return [
        {
          id,
          key,
          name: npc.name!,
          role,
          scout: npc.skills.security as number,
          carrier: npc.skills.athletics as number,
          cut,
          growth,
          bank: memory.recall('deadwood-reblooms:bank')?.data,
          held,
          available: !held && npc.health > 0
        }
      ];
    });
  }

  public assign(id: string, role: 'scout' | 'carrier'): void {
    if (this.street.busy) return;
    const members = this.members;
    const person = members.find(member => member.id === id);
    if (!person?.available || person.role === role) return;
    const previous = members.find(member => member.role === role);
    if (previous) {
      if (person.role) V.per_npc[previous.key].street_role = person.role;
      else delete V.per_npc[previous.key].street_role;
    }
    V.per_npc[person.key].street_role = role;
  }

  private get pair() {
    const members = this.members;
    const scout = members.find(member => member.role === 'scout' && member.available);
    const carrier = members.find(member => member.role === 'carrier' && member.available);
    if (!scout || !carrier) return;
    // 关系按固定顺序只记一条，交换分工后仍是老搭档。
    const [first, second] = ['per:' + scout.key, 'per:' + carrier.key].sort();
    const familiar = maplebirch.npc.social.relations(first, second).includes(partners);
    return { scout, carrier, first, second, familiar };
  }

  public get ready(): boolean {
    return !!this.pair;
  }

  public get cut(): number {
    return this.members.reduce((sum, member) => sum + (member.role ? member.cut : 0), 0);
  }

  public get familiar(): boolean {
    return !!this.pair?.familiar;
  }

  public get contacts() {
    const pair = this.pair;
    return pair?.familiar ? [pair.scout, pair.carrier].filter(mate => mate.bank !== 'betrayed') : [];
  }

  public get score(): number {
    const pair = this.pair;
    if (!pair) return 0;
    return Math.min(1000, Math.floor((pair.scout.scout + pair.carrier.carrier) / 2) + (pair.familiar ? 50 : 0));
  }

  public grow(): void {
    const pair = this.pair;
    if (!pair) return;
    const { scout, carrier, first, second } = pair;
    V.per_npc[scout.key].skills.security = Math.min(1000, scout.scout + scout.growth);
    V.per_npc[carrier.key].skills.athletics = Math.min(1000, carrier.carrier + carrier.growth);
    maplebirch.npc.social.relate(first, second, partners);
  }
}
