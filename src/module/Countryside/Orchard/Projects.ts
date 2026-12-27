import plans from '@/assets/Countryside/orchard/projects.json';
import type Orchard from '../Orchard';

const catalogue = new Map(plans.map(plan => [plan.id, plan]));

export default class Projects {
  public constructor(private readonly orchard: Orchard) {}

  public get ready(): boolean {
    return V.alexFarm.stage >= 7 && C.npc.Alex.init === 1 && !V.statFreeze && !V.replayScene && !V.frozenValues && !V.possessed && !this.orchard.farmInterrupted;
  }

  // 原版开工就已付款。灌溉设施每次只接通一块田，不能按同名工程整批排除。
  private level(field: string): number {
    const upgrades = V.alexFarm.upgrades;
    const current = catalogue.get(upgrades.buildInProgress);
    const built = upgrades[field] ?? 0;
    return current?.field === field ? current.level || built + 1 : built;
  }

  public get pending() {
    return this.orchard.state.projects.queue.flatMap(({ id, level }) => {
      const plan = catalogue.get(id);
      return plan && level > this.level(plan.field) ? [{ ...plan, level }] : [];
    });
  }

  public get cost(): number {
    return this.pending.reduce((total, plan) => total + plan.cost, 0);
  }

  public get next() {
    if (!this.ready || V.nextPassage || V.nextPassageCheck || V.combat) return;
    const plan = plans.find(item => item.passage === this.orchard.core.passage.title);
    if (!plan || (plan.field !== 'wall' && V.alexFarm.stage < 8)) return;
    const jobs = this.pending.filter(job => job.field === plan.field);
    const level = Math.max(this.level(plan.field), ...jobs.map(job => job.level)) + 1;
    if (jobs.some(job => job.level === plan.level)) return { ...plan, queued: true };
    if (plan.level ? plan.level !== level : level > Math.min(9, V.plots.farm.length)) return;
    return { ...plan, level, queued: false };
  }

  public add({ id, level }: { id: string; level: number }): void {
    const offer = this.next;
    if (!offer || offer.queued || offer.id !== id || offer.level !== level) return;
    this.orchard.state.projects.queue.push({ id, level });
    this.start(true);
  }

  public start(manual = false): void {
    const { projects } = this.orchard.state;
    if (!projects.queue.length || !this.ready) return;
    const day = Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
    if (!manual && projects.day === day) return;
    projects.day = day;
    const pending = this.pending;
    if (pending.length !== projects.queue.length) projects.queue = pending.map(({ id, level }) => ({ id, level }));
    const job = pending[0];
    const upgrades = V.alexFarm.upgrades;
    if (!job || projects.paused || upgrades.buildInProgress || job.level !== (upgrades[job.field] ?? 0) + 1) return;
    if (job.field !== 'wall' && V.alexFarm.stage < 8) return;
    if (job.field === 'irrigatedFields' && job.level > Math.min(9, V.plots.farm.length)) return;
    // 原版建造先经过 20 分钟再扣款，跨午夜时不能抢在原版前开工。
    if (!manual && plans.some(plan => plan.passage === V.passage)) return;
    const fund = this.orchard.partnership;
    if (fund.state.agreed) {
      const shortfall = job.cost - fund.state.treasury;
      if (!Number.isSafeInteger(fund.state.expenses + job.cost) || (shortfall > 0 && !fund.contribute(shortfall / 100)) || !fund.spend(job.cost)) return;
    } else {
      if (V.money < job.cost) return;
      this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<money -${job.cost} 'farmUpgrades'>>`);
    }
    upgrades.buildInProgress = job.id;
    upgrades.daysUntilBuilt = job.days;
    projects.queue.shift();
  }
}
