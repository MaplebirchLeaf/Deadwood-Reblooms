type Part = 'breast' | 'penis' | 'bottom';
type Direction = 'growth' | 'reduction';
export interface PartnerMedicineState {
  doses: Partial<Record<string, { day: number; progress: Partial<Record<Part, number>> }>>;
}

const affection: Partial<Record<string, number>> = { Robin: 25, Whitney: 30, Kylar: 25, Sydney: 30, Mason: 35, Wren: 35, Remy: 45 };

/** 原版药片库存供双方共用，每人每天只接受一剂，七剂推进一档。 */
export default class PartnerMedicine {
  public constructor(private readonly core: typeof maplebirch) {}

  private get state(): PartnerMedicineState {
    return V.LifeSimulation.partner_medicine;
  }

  public present(name: string): boolean {
    return (
      !!V.LifeSimulation &&
      Array.isArray(V.npc) &&
      V.npc.includes(name) &&
      setup.NPCNameList.includes(name) &&
      C.npc[name]?.init === 1 &&
      C.npc[name].state === 'active' &&
      window.isLoveInterest(name) &&
      !V.combat &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.possessed &&
      !V.eventforced &&
      !V.worn.face.type.includes('gag') &&
      !window.pcAreArmsBound('both') &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      V.arousal < V.arousalmax
    );
  }

  public get stock() {
    return (['breast', 'penis', 'bottom'] as const).flatMap(part =>
      (['growth', 'reduction'] as const).map(direction => ({ part, direction, id: `${part} ${direction}` })).filter(item => (V.sexStats?.pills?.pills?.[item.id]?.owned ?? 0) > 0)
    );
  }

  public response(name: string): 'open' | 'refused' | 'pregnant' | 'today' {
    if (!this.present(name)) return 'refused';
    if (window.npcIsPregnant(name)) {
      const knows = window.npcBellyVisible(name) || window.getActivePregnancies(name).some(record => window.knowsPregnancy(record.pregnancyId, 'pc'));
      return knows ? 'pregnant' : 'refused';
    }
    if (this.state.doses[name]?.day === Time.days) return 'today';
    const npc = C.npc[name];
    return npc.love >= (affection[name] ?? 25) && (name !== 'Wren' || npc.trust >= 60) ? 'open' : 'refused';
  }

  public canTake(name: string, part: Part, direction: Direction): boolean {
    if (this.response(name) !== 'open' || !(V.sexStats?.pills?.pills?.[`${part} ${direction}`]?.owned > 0)) return false;
    const npc = C.npc[name];
    if (part === 'penis' && (npc.penis === 'none' || !(npc.penissize > 0))) return false;
    const size = npc[`${part}size`] ?? (part === 'bottom' ? 2 : undefined);
    const minimum = part === 'penis' ? 1 : 0;
    const maximum = part === 'penis' && this.core.get('Breakthroughs') ? 5 : 4;
    return Number.isFinite(size) && (direction === 'growth' ? size < maximum : size > minimum);
  }

  public give(name: string, part: Part, direction: Direction): 'changed' | 'first' | 'taken' | 'refused' {
    if (!this.canTake(name, part, direction)) return 'refused';
    const dose = (this.state.doses[name] ??= { day: -1, progress: {} });
    const first = dose.day < 0;
    V.sexStats.pills.pills[`${part} ${direction}`].owned--;
    dose.day = Time.days;
    const progress = (dose.progress[part] ?? 0) + (direction === 'growth' ? 1 : -1);
    if (Math.abs(progress) < 7) {
      dose.progress[part] = progress;
      return first ? 'first' : 'taken';
    }
    dose.progress[part] = 0;
    const npc = C.npc[name];
    const key = `${part}size`;
    npc[key] = (npc[key] ?? 2) + Math.sign(progress);
    if (part === 'breast') npc.breastdesc = npc.breastsize > 0 ? 'breasts' : undefined;
    this.core.npc.NamedNPC.prototype.bodyPartdescription.call(npc);
    // 当前遭遇记录可能已装载，只同步这个人的尺寸和描述，不重新生成器官。
    for (const loaded of V.NPCList ?? []) {
      if (loaded?.fullDescription !== name) continue;
      loaded[key] = npc[key];
      for (const field of [`${part}desc`, ...(part === 'breast' ? ['breastsdesc'] : [])]) loaded[field] = npc[field];
    }
    return 'changed';
  }
}
