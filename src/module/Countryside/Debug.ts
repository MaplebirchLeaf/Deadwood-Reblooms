import preview from '@/assets/Countryside/debug.json';
import Debug from '../DeadwoodReblooms/Debug';
import type Countryside from '../Countryside';
import OrchardDebug from './Orchard/Debug';

const months: Record<string, number> = preview.months;
const scenes =
  /^(?:Farm (?:Rest|Alex Bedroom|Upgrades|Work|Woodland|Kitchen.*)|Ocean Breeze|Deadwood Reblooms (?:Orchard.*|Robin (?:Accounts|Shop(?: Apricot Juice)?)|Farm .*|Mushroom (?:Lesson|Beds)|Berry Patch|Cafe Supply))$/;

export default class CountrysideDebug {
  private scene = '';

  public get test(): string | undefined {
    return Debug.testing('Countryside') ? this.scene : undefined;
  }

  public constructor(private readonly countryside: Countryside) {}

  public register(): void {
    Debug.register('Countryside', {
      title: ['Countryside', '田园纪事'],
      journal: "<<run maplebirch.get('Countryside').debug.journal()>>",
      tests: Object.entries(preview.tests)
        .filter(([id]) => {
          if (['orchard-week', 'orchard-reply', 'orchard-supply'].includes(id)) return !!this.countryside.core.get('Romance');
          if (['orchard-morning', 'orchard-payroll', 'orchard-trapper', 'orchard-funds', 'orchard-deficit'].includes(id)) return !!this.countryside.core.get('Finance');
          return true;
        })
        .map(([id, [en, cn]]) => [en, cn, `<<deadwood-reblooms-debug-countryside '${id}'>>`])
    });
  }

  public journal(): void {
    const sample = clone(this.countryside.defaults);
    const { orchard } = sample;
    orchard.partnership.agreed = true;
    orchard.partnership.treasury = 25000;
    orchard.worker.hired = true;
    orchard.worker.paid_until = Time.date.timeStamp + 2 * TimeConstants.secondsPerDay;
    orchard.winery.installed = true;
    orchard.winery.batches = [{ id: 0, recipe: 'cider', bottles: 8, ready_at: Time.date.timeStamp }];
    orchard.contract_day = Time.days;
    orchard.farm_contract = { type: 'apple', amount: 50, price: 30, bond: 150, deadline: Time.days + 3, status: 'pending' };
    sample.cafe_order = { type: 'honey', amount: 40, price: 100, day: Time.days, deadline: Time.days + 4, status: 'pending' };
    sample.apiary = { flowers: true, hives: [{ settled_at: Time.date.timeStamp - 604800, ripe_at: Time.date.timeStamp - 3600 }] };
    Debug.journal('<<deadwood-reblooms-countryside-journal>>', { Countryside: sample });
  }

  public prepare(scene: string): string {
    Debug.stop();
    Debug.isolate('Countryside', scenes);
    this.scene = scene;
    V.Countryside = clone(this.countryside.defaults);
    Object.assign(V, {
      location: 'alex_farm',
      outside: 1,
      eventskip: 1,
      combat: 0,
      eventforced: 0,
      possessed: 0,
      leftarm: 0,
      rightarm: 0,
      stress: 0,
      tiredness: 0,
      exposed: 0,
      exposedRaw: 0,
      money: Math.max(50000, V.money)
    });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    const month = months[scene] ?? 6;
    const date = new DateTime(Time.year + Number(Time.month >= month), month, 12, 10);
    if (scene === 'orchard-year' || scene === 'orchard-spring') date.addDays(-date.day);
    if (['orchard-week', 'orchard-funds', 'orchard-deficit'].includes(scene)) date.addDays(7 - date.weekDay);
    Debug.date(date);
    Object.assign(C.npc.Alex, { init: 1, state: 'active', love: 60 });
    V.alexFarm.stage = 12;
    V.alexFarm.upgrades.woodland = 1;
    Object.assign(V.alexFarm.assault, { fight: false, happenedWhilePcAway: false, daysUntilNext: 2 });
    const forms = this.countryside.core.get('MoreTransformations');
    if (forms && ['berries', 'orchard-harvest'].includes(scene)) {
      const { shrine } = V.MoreTransformations;
      shrine.stage = 3;
      Object.assign(shrine.wish, { kind: 'harvest', day: forms.day, status: 'pending', shared: true });
    }
    if (scene.startsWith('orchard-')) return new OrchardDebug(this.countryside).prepare(scene);
    const stamp = Time.date.timeStamp;
    const day = Math.floor(stamp / TimeConstants.secondsPerDay);
    const state = V.Countryside;
    this.countryside.orchard.unlock('farm', true);
    if (scene === 'winter-woodland') {
      state.apiary = { flowers: false, hives: [] };
      Object.assign(state.mushrooms, { day, found: true, learned: true });
      Object.assign(state.berries, { day, known: ['blackberry'] });
      V.foodstuff.mushroom.amount = 1;
      return 'Farm Woodland';
    }
    if (scene === 'berries') {
      Object.assign(state.berries, { day, cleared: [0, 1], known: ['deadwood_reblooms_blueberry'], plots: [{ type: 'deadwood_reblooms_blueberry', growth_left: 0, ripe: 8, water: 3 }, null, null] });
      return 'Deadwood Reblooms Berry Patch';
    }
    if (scene === 'mushrooms') {
      Object.assign(state.mushrooms, { day, found: true, learned: true, plots: [{ type: 'mushroom', growth_left: 0, ripe: 5, water: 3 }] });
      return 'Deadwood Reblooms Mushroom Beds';
    }
    const ripe = scene === 'hives-autumn' ? new DateTime(Time.year, 8, 31, 8).timeStamp : stamp - 3600;
    state.apiary = { flowers: true, hives: [{ settled_at: ripe - 604800, ripe_at: ripe }] };
    if (['hives-pair', 'hives-skilled', 'hives-autumn'].includes(scene)) {
      if (scene === 'hives-skilled') state.apiary.hives[0].harvested = true;
      state.apiary.hives.push({ ...state.apiary.hives[0] });
    }
    if (scene === 'cafe') {
      V.location = 'cafe';
      const { cafe } = this.countryside;
      state.cafe_order = { type: 'honey', amount: cafe.amount, price: cafe.price, day: Time.days, deadline: Time.days + 6, status: 'pending' };
      V.foodstuff.honey.amount = cafe.amount;
      return 'Deadwood Reblooms Cafe Supply';
    }
    return 'Deadwood Reblooms Farm Apiary';
  }
}
