import trade from '@/assets/Countryside/orchard/trade.json';
import type Countryside from '../../Countryside';
import defaults from '../../Finance/Defaults';
import { fertiliser_days, fruiting_days, moisture_days } from './Species';
import type { WineRecipe } from './Winery';

export default class Debug {
  public constructor(private readonly countryside: Countryside) {}

  public prepare(scene: string): string {
    const { orchard } = this.countryside;
    const { state, winery, contracts } = orchard;
    const wiki = orchard.core.SugarCube.Wikifier;
    const rollover = scene === 'orchard-year' || scene === 'orchard-spring';
    if (rollover || ['orchard-week', 'orchard-funds', 'orchard-deficit'].includes(scene)) Time.setTime(23, 55);
    if (scene.startsWith('orchard-rest')) Time.setTime(13, 0);
    if (scene === 'orchard-morning' || scene === 'orchard-payroll') Time.setTime(7, 55);
    if (scene === 'orchard-trapper') Time.setTime(15, 55);
    wiki.wikifyEval('<<farm_work_update>>');
    V.alexFarm.workday.alexTask = 'admin';
    state.site = 'farm';
    if (scene.startsWith('orchard-rest')) {
      if (scene === 'orchard-rest-winter')
        V.Countryside.apiary = { flowers: true, hives: [{ settled_at: new DateTime(Time.year, 7, 15, 8).timeStamp, ripe_at: new DateTime(Time.year + 1, 3, 4, 8).timeStamp }] };
      V.stress = V.trauma = 10;
      C.npc.Alex.love = 40;
      orchard.core.once(':passagestart', () => {
        T.danger = 1;
      });
      Object.assign(V.alexFarm.workday, { alexTask: 'relax', alexRests: 1, lastUpdateSlot: 22 });
      V.alexFarm.upgrades.irrigatedFields = 9;
      V.phase = 1;
      return 'Farm Rest';
    }
    if (scene === 'orchard-open' || scene === 'orchard-winter') {
      if (scene === 'orchard-winter') V.foodstuff.mushroom.amount = 1;
      V.location = 'alex_cottage';
      return 'Farm Upgrades';
    }
    orchard.unlock('farm', true);
    if (['orchard-morning', 'orchard-payroll', 'orchard-trapper', 'orchard-funds', 'orchard-deficit'].includes(scene)) {
      V.Finance = structuredClone(defaults);
      orchard.core.get('Finance')!.market.advance(Time.days);
      V.Finance.real_estate.last_managed_day = Time.days;
      Object.assign(V.Finance.bank, { opened: true, opened_day: Time.days, bank_interest_last_day: Time.days, debit_card: true, balance: 0, payment_method: 'cash' });
    }
    switch (scene) {
      case 'orchard-funds':
      case 'orchard-deficit': {
        V.location = 'alex_cottage';
        V.money = 5000;
        Object.assign(V.alexFarm.upgrades, { coop: 0, buildInProgress: null, daysUntilBuilt: 0 });
        const short = scene === 'orchard-deficit';
        state.projects.queue.push({ id: 'coop 1', level: 1 });
        Object.assign(state.partnership, { agreed: true, treasury: short ? 90000 : 235000, loans: { pc: 10000, partner: 5000 }, next_settlement: Time.days + 1 });
        orchard.core.get('Finance')!.bank.loan.open(100, 7);
        const bank = V.Finance.bank;
        bank.loan_interest_last_day = Time.days - 6;
        bank.loan_next_payment_day = bank.loan_due_day = Time.days + 1;
        bank.balance = short ? 10000 : Math.ceil(bank.loan_debt * bank.loan_rate);
        return 'Farm Upgrades';
      }
      case 'orchard-trapper':
        wiki.wikifyEval("<<generateNPC 1 a>><<saveNPC 0 'deadwood_orchard_trapper'>><<endevent>>");
        V.Finance.bank.balance = orchard.staff.terms.weekly_wage;
        Object.assign(state.staff, { status: 'injured', injuries: 2, recover_day: Time.days, paid_until: Time.days, auto_renew: true, report: 'injured' });
        return 'Deadwood Reblooms Orchard Staff';
      case 'orchard-year':
      case 'orchard-spring':
      case 'orchard-payroll':
      case 'orchard-harvest':
      case 'orchard-quince': {
        const species = rollover || scene === 'orchard-quince' ? 'quince' : 'apple';
        if (rollover) {
          const { day } = state;
          Object.assign(V.Countryside.berries, { day, cleared: [0, 1], known: ['blackberry'], plots: [{ type: 'blackberry', growth_left: 1, water: 2, ripe: 0 }, null, null] });
          Object.assign(V.Countryside.mushrooms, { day, found: true, learned: true, plots: [{ type: 'mushroom', growth_left: 1, water: 2, ripe: 0 }] });
          const spring = new DateTime(Time.year + Number(Time.month === 12), 3, 1, 8);
          V.Countryside.apiary = { flowers: true, hives: [{ settled_at: spring.timeStamp, ripe_at: spring.addDays(3).timeStamp }] };
          state.soil.farm[0] = { base_quality: 1, quality: 1 };
        }
        state.known.pushUnique(species);
        state.seed = species;
        state.selected = 0;
        state.tool = 'harvest';
        state.clearing.farm[0] = 0;
        state.farm[0] = {
          species,
          growth: orchard.species[species].mature_days,
          moisture: moisture_days,
          fertiliser: fertiliser_days,
          harvests: 0,
          fruiting: rollover ? fruiting_days - 1 : 0,
          fruit: rollover ? [] : [{ type: species, amount: 6 }]
        };
        if (scene === 'orchard-payroll') {
          wiki.wikifyEval("<<generateNPC 1 a>><<saveNPC 0 'deadwood_orchard_worker'>><<endevent>>");
          const stamp = Time.date.timeStamp;
          Object.assign(state.worker, { hired: true, paid_from: stamp - 604800, paid_until: stamp, auto_renew: true, pick: true });
          Time.setTime(8, 5);
          orchard.advance();
        }
        return 'Deadwood Reblooms Orchard';
      }
      case 'orchard-contract':
      case 'orchard-shortage':
      case 'orchard-quince-kitchen': {
        const kitchen = scene === 'orchard-quince-kitchen';
        const type = kitchen ? 'quince' : 'apple';
        const amount = contracts.quantities[0];
        const quote = contracts.quote(type, amount)!;
        state.known.pushUnique(type);
        state.contract_day = Time.days;
        state.farm_contract = { type, amount, ...quote, deadline: Time.days + trade.contract_days, status: 'pending' };
        V.foodstuff[type].amount = amount + (kitchen ? 1 : scene === 'orchard-shortage' ? -1 : 0);
        if (!kitchen) return 'Deadwood Reblooms Orchard Farm Contract';
        wiki.wikifyEval('<<learn_recipe "quince_jam">>');
        V.foodstuff.sugar.amount = V.foodstuff.honey.amount = 1;
        V.lastRecipeViewed = 'quince_jam';
        return 'Farm Kitchen';
      }
      case 'orchard-morning': {
        for (const key of ['deadwood_orchard_worker', 'deadwood_orchard_carrier']) {
          wiki.wikifyEval(`<<generateNPC 1 a>><<saveNPC 0 '${key}'>><<endevent>>`);
        }
        const stamp = Time.date.timeStamp;
        Object.assign(state.worker, { hired: true, paid_from: stamp, paid_until: stamp + 604800, haul: true });
        for (const { type, amount } of orchard.market.stock()) if (amount) V.foodstuff[type].amount = 0;
        V.foodstuff.apple.amount = 140;
        state.reserve.apple = 10;
        state.contract_day = Time.days;
        state.farm_contract = { type: 'apple', amount: 50, ...contracts.quote('apple', 50)!, deadline: Time.days + trade.contract_days, status: 'pending' };
        winery.state.installed = true;
        Object.assign(winery.state.automation, { ready_at: stamp, bottle: true, recipe: 'cider' });
        winery.state.batches.push({ id: winery.state.next_id++, recipe: 'cider', bottles: winery.terms.bottles_per_batch, ready_at: stamp + 3600 });
        Time.setTime(9, 5);
        orchard.advance();
        return 'Deadwood Reblooms Orchard Winery';
      }
      case 'orchard-ask':
        state.apricot_credit = 'ask';
        return 'Deadwood Reblooms Orchard Alex';
      case 'orchard-supply':
      case 'orchard-reply':
      case 'orchard-week': {
        V.location = 'deadwood_reblooms_robin_shop';
        Object.assign(C.npc.Robin, { init: 1, state: 'active', trauma: 0 });
        V.Romance.robin = clone(orchard.core.get('Romance')!.defaults.state.robin);
        const robin = V.Romance.robin;
        robin.shop = true;
        if (scene !== 'orchard-week') {
          Time.setTime(19, 0);
          V.robin.locationOverride = { location: 'shop', during: [19, 20] };
          V.robin.punishment.current = 'none';
          V.robin.hurt.daysLeft = 0;
        }
        if (scene === 'orchard-reply') {
          state.apricot_credit = 'ready';
          state.apricot_servings = 3;
          return 'Deadwood Reblooms Orchard Robin Order';
        }
        orchard.core.get('Romance')!.robin.shop.partnership.agree();
        winery.state.installed = winery.state.shop_enabled = true;
        if (scene === 'orchard-supply') {
          V.location = 'alex_farm';
          robin.investment.treasury = robin.investment.reserve;
          winery.state.stock.cider = winery.terms.shop_supply_quantity;
          winery.state.batches.push({ id: winery.state.next_id++, recipe: 'cider', bottles: winery.terms.bottles_per_batch, ready_at: Time.date.timeStamp });
          Object.assign(winery.state.automation, { ready_at: Time.date.timeStamp - 86400, supply: true });
          orchard.advance();
          return 'Deadwood Reblooms Orchard Winery';
        }
        state.last_supply_day = Time.days;
        winery.state.shop_stock.cider = winery.terms.shop_stock_limit;
        return 'Deadwood Reblooms Robin Accounts';
      }
      case 'orchard-wine':
      case 'orchard-fermenting': {
        const { bottles_per_batch: bottles, bottle_cost, recipes, ingredients_per_batch } = winery.terms;
        const { id, ingredient } = recipes[0];
        const fermenting = scene === 'orchard-fermenting';
        const ready_at = Time.date.timeStamp + (fermenting ? winery.terms.start_minutes * 60 : 0);
        if (fermenting) V.foodstuff[ingredient].amount = ingredients_per_batch;
        winery.state.installed = true;
        winery.state.batches = [{ id: winery.state.next_id++, recipe: id as WineRecipe, bottles, ready_at }];
        V.money = Math.max(V.money, bottles * bottle_cost);
        return 'Deadwood Reblooms Orchard Winery';
      }
      default:
        return 'Deadwood Reblooms Orchard';
    }
  }
}
