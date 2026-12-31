import Invitations from '@/module/DeadwoodReblooms/Invitations';
type Part = 'breast' | 'penis' | 'bottom';
type Direction = 'growth' | 'reduction';
export interface PartnerMedicineState {
  doses: Partial<Record<string, { day: number; progress: Partial<Record<Part, number>> }>>;
}

type Pill = { name: string; type: Part; subtype: Direction; owned(): number };

/** 原版药片库存供双方共用，每人每天只接受一剂，四剂推进一档。 */
export default class PartnerMedicine {
  public constructor(private readonly core: typeof maplebirch) {}

  public present(name: string): boolean {
    return (
      !!V.LifeSimulation &&
      Array.isArray(V.npc) &&
      V.npc.includes(name) &&
      setup.NPCNameList.includes(name) &&
      Invitations.available(name) &&
      V.ivoryWraith.mimic.npc !== name &&
      (name !== 'Avery' || (!['bath', 'party_prepare'].includes(V.avery_mansion?.schedule) && (V.avery_mansion?.schedule !== 'pool' || V.avery_pool !== 'swim'))) &&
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

  public get stock(): Pill[] {
    return setup.pills.filter((pill: Pill) => ['breast', 'penis', 'bottom'].includes(pill.type) && ['growth', 'reduction'].includes(pill.subtype) && pill.owned() > 0);
  }

  public response(name: string): 'open' | 'refused' | 'today' {
    if (!this.present(name) || window.npcIsPregnant(name)) return 'refused';
    if (V.LifeSimulation.partner_medicine.doses[name]?.day === Time.days) return 'today';
    return C.npc[name].love >= (name === 'Whitney' ? 30 : 25) ? 'open' : 'refused';
  }

  public fits(name: string, { type: part, subtype: direction }: Pill): boolean {
    const npc = C.npc[name];
    if (part === 'penis' && (npc.penis === 'none' || !(npc.penissize > 0))) return false;
    const size = npc[`${part}size`] ?? (part === 'bottom' ? 2 : undefined);
    const minimum = part === 'penis' ? 1 : 0;
    const maximum = part === 'breast' ? setup.breastSizes.length - 1 : part === 'penis' && this.core.get('Breakthroughs') ? 5 : 4;
    return Number.isFinite(size) && (direction === 'growth' ? size < maximum : size > minimum);
  }

  public canTake(name: string, pill: Pill): boolean {
    return this.response(name) === 'open' && pill.owned() > 0 && this.fits(name, pill);
  }

  public give(name: string, pill: Pill): 'changed' | 'first' | 'taken' | 'refused' {
    if (!this.canTake(name, pill)) return 'refused';
    const { type: part, subtype: direction } = pill;
    const dose = (V.LifeSimulation.partner_medicine.doses[name] ??= { day: -1, progress: {} });
    const first = dose.day < 0;
    V.sexStats.pills.pills[pill.name].owned--;
    dose.day = Time.days;
    const progress = (dose.progress[part] ?? 0) + (direction === 'growth' ? 1 : -1);
    if (Math.abs(progress) < 4) {
      dose.progress[part] = progress;
      return first ? 'first' : 'taken';
    }
    dose.progress[part] = 0;
    const npc = C.npc[name];
    const key = `${part}size`;
    npc[key] = (npc[key] ?? 2) + Math.sign(progress);

    // 原版胸部从 0 起算，框架描述从 1 起算。仅更新本次改变的部位。
    const body = { [key]: part === 'breast' ? npc[key] + 1 : npc[key], penis: npc.penis, descCache: (npc.descCache ??= {}) };
    this.core.npc.NamedNPC.prototype.describeBody.call(body);
    const fields = part === 'breast' ? ['breastdesc', 'breastsdesc'] : [`${part}desc`];
    for (const field of fields) npc[field] = body[field];
    // 当前遭遇记录可能已装载，只同步这个人的尺寸和描述，不重新生成器官。
    for (const loaded of V.NPCList ?? []) {
      if (loaded?.fullDescription !== name) continue;
      loaded[key] = npc[key];
      for (const field of fields) loaded[field] = npc[field];
    }
    return 'changed';
  }
}
