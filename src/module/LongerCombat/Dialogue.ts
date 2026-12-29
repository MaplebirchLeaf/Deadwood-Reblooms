import type { NPCBase } from '@scml-dol-maplebirch/types';

type DialogueHistory = Record<string, string>;

export default class Dialogue {
  private static readonly NPC_KEY = 'deadwood-reblooms:LongerCombat:npc';
  private static readonly STATE_PARTS = ['lefthand', 'righthand', 'mouth', 'penis', 'vagina'] as const;
  public readonly lastLines = new Map<number, { name: string; lines: DialogueHistory }>();

  public constructor(readonly core: typeof maplebirch) {}

  private describe(npc: NPCBase, possessive: string): string {
    const lines: string[] = [];
    for (const part of Dialogue.STATE_PARTS) {
      const state = npc[part];
      if (!state) continue;
      const key = `${Dialogue.NPC_KEY}:${part}:${state}`;
      if (this.core.services.translator.has(key)) lines.push(this.core.t(key));
    }
    if (!lines.length) return '';
    const english = possessive.charAt(0).toUpperCase() + possessive.slice(1);
    const chinese = possessive.endsWith('的') ? possessive : possessive + '的';
    return lanSwitch(lines.map(line => english + line).join(' '), chinese + lines.join(''));
  }

  private get stage(): 'early' | 'middle' | 'late' {
    const options = V.options.maplebirch.LongerCombat;
    const round = (V.DeadwoodReblooms.encounter_rounds ?? 0) + 1;
    const max = options.unlimited ? 10 : options.max;
    const early = Math.max(1, Math.floor(max / 3));
    const middle = Math.max(early + 1, Math.floor((max * 2) / 3));
    return round <= early ? 'early' : round <= middle ? 'middle' : 'late';
  }

  private line(prefix: string, previous?: string): string {
    const lines: string[] = [];
    for (let i = 0; this.core.services.translator.has(`${prefix}:${i}`); i++) {
      const line = this.core.t(`${prefix}:${i}`);
      if (line) lines.push(line);
    }
    return this.core.utils.either(lines.filter(line => line !== previous)) ?? lines[0] ?? '';
  }

  private pairs(npc: NPCBase): Set<string> {
    const pairs = new Set<string>();
    for (const part of ['penis', 'vagina'] as const) {
      const use = npc[part];
      if (use === 'otheranus') pairs.add('anus:penis');
      else if (use === 'anus' || use === 'anusdouble') pairs.add('penis:anus');
      else if (use === 'penis') pairs.add(`${part}:penis`);
      else if (use === 'vagina' || use === 'vaginadouble') pairs.add(`${part}:vagina`);
    }
    return pairs;
  }

  private reaction(npc: NPCBase, index: number): string {
    if (!npc.pronouns || (typeof npc.age === 'number' && npc.age < 18)) return '';
    const gender = npc.gender;
    if (gender !== 'm' && gender !== 'f' && gender !== 'h') return '';
    const name = typeof npc.fullDescription === 'string' ? npc.fullDescription : '';
    if (name === 'Great Hawk' && npc.type !== 'harpy') return '';
    if (name === 'Black Wolf' && npc.type !== 'wolfboy' && npc.type !== 'wolfgirl') return '';
    const description = this.describe(npc, npc.pronouns.his);
    if (Number(V.underwater) > 0 || V.combat_silenced) return description;

    const type = V.consensual === 1 ? 'consensual' : 'forced';
    const group = npc.adult === 1 ? 'adult' : 'collegestudent';
    const stage = this.stage;
    const history = this.lastLines.get(index);
    const lines: DialogueHistory = history?.name === name ? history.lines : {};
    const character = name === 'Sydney' ? `Sydney:${(C.npc?.Sydney?.corruption ?? 0) >= 10 ? 'corrupt' : 'pure'}` : name;
    const space = lanSwitch(' ', '');
    const personal: string[] = [];
    const shared: string[] = [];
    for (const pair of this.pairs(npc)) {
      const [organ, target] = pair.split(':');
      const named = `${Dialogue.NPC_KEY}:named:${character}:${organ}:${type}`;
      if (organ !== 'anus' && organ !== target && this.core.services.translator.has(`${named}:${stage}:0`)) personal.push(named);
      else {
        const generic = `${Dialogue.NPC_KEY}:${pair}:${type}:${group}`;
        if (this.core.services.translator.has(`${generic}:${stage}:0`)) shared.push(generic);
      }
    }
    const pool = this.core.utils.either(personal.length ? personal : shared);
    if (!pool) return description;
    const speech = this.line(`${pool}:${stage}`, lines[pool]);
    if (!speech) return description;
    lines[pool] = speech;
    this.lastLines.set(index, { name, lines });
    const quote = lanSwitch(`"${speech}"`, `“${speech}”`);
    const speaker = npc.pronouns.he + space + this.core.t(`${Dialogue.NPC_KEY}:says`).trim();
    return (description ? description + space : '') + quote + space + speaker;
  }

  public render(write: (text: string) => void, short: boolean): void {
    write(short ? '<<ejaculation "short">>' : '<<ejaculation>>');

    let continued = false;
    for (let i = 0; i < V.enemynomax; i++) {
      const npc = V.NPCList[i];
      if (!npc || npc.active !== 'active' || npc.stance === 'defeated') continue;
      const text = this.reaction(npc, i);
      if (!text) continue;
      if (continued || V.enemyno > 1) {
        const name = lanSwitch(npc.fullDescription, npc.fullDescription_CN) || npc.fullDescription || npc.pronouns?.he || '';
        write((continued ? '<br>' : '') + name + lanSwitch(': ', '：'));
      }
      write(text);
      continued = true;
    }
  }
}
