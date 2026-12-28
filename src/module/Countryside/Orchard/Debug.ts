import trade from '@/assets/Countryside/orchard/trade.json';
import type Countryside from '../../Countryside';
import defaults from '../../Finance/Defaults';
import type { Berry } from '../Berries';
import { species, type OrchardSpecies, fertiliser_days, fruiting_days, moisture_days } from './Species';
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
    if (['orchard-morning', 'orchard-picking', 'orchard-payroll', 'orchard-vintage'].includes(scene)) Time.setTime(7, 55);
    if (scene === 'orchard-trapper') Time.setTime(15, 55);
    wiki.wikifyEval('<<farm_work_update>>');
    V.alexFarm.workday.alexTask = 'admin';
    state.site = 'farm';
    if (['orchard-vines', 'orchard-grapes', 'orchard-vintage', 'orchard-wine', 'orchard-fermenting', 'orchard-gooseberry', 'orchard-week', 'orchard-morning', 'orchard-supply'].includes(scene))
      V.Countryside.knowledge.push('wine');
    if (scene === 'orchard-rest-winter') V.Countryside.knowledge.push('bees');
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
    if (['orchard-morning', 'orchard-vintage', 'orchard-payroll', 'orchard-trapper', 'orchard-funds', 'orchard-deficit'].includes(scene)) {
      V.Finance = structuredClone(defaults);
      orchard.core.get('Finance')!.market.advance(Time.days);
      V.Finance.real_estate.last_managed_day = Time.days;
      Object.assign(V.Finance.bank, { opened: true, opened_day: Time.days, bank_interest_last_day: Time.days, debit_card: true, balance: 0, payment_method: 'cash' });
    }
    switch (scene) {
      case 'orchard-fridge':
        V.location = 'alex_cottage';
        V.outside = 0;
        delete V.phase2;
        V.alexFarm.daysUntilBaileyVisits = 2;
        Object.assign(V.alexFarm.upgrades, { coop: 1, barn: 1 });
        Object.assign(V.alexFarm.stock, { eggs: 12, milk: 9, cream: 6, truffles: 3 });
        orchard.partnership.agree();
        for (const key of ['chicken_egg', 'bottle_of_milk']) {
          V.foodstuff[key].amount = 0;
          delete V.foodstuff[key].alternative;
        }
        V.foodstuff.rice.amount = V.foodstuff.sugar.amount = 3;
        wiki.wikifyEval('<<learn_recipe "milk_pudding">>');
        V.lastRecipeViewed = 'milk_pudding';
        return 'Farm Stock';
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
      case 'orchard-picking':
      case 'orchard-payroll':
      case 'orchard-harvest':
      case 'orchard-quince': {
        const species = rollover || scene === 'orchard-quince' ? 'quince' : 'apple';
        if (rollover) {
          V.Countryside.knowledge.push('bees', 'berries', 'mushrooms');
          const { day } = state;
          Object.assign(V.Countryside.berries, { day, cleared: [0, 1], known: ['blackberry'] });
          V.Countryside.berries.plots[0] = { type: 'blackberry', growth_left: 1, water: 2, ripe: 0 };
          Object.assign(V.Countryside.mushrooms, { day, found: true, plots: [{ type: 'mushroom', growth_left: 1, water: 2, ripe: 0 }] });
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
          growth: orchard.fruit[species].mature_days,
          moisture: moisture_days,
          fertiliser: fertiliser_days,
          harvests: 0,
          fruiting: rollover ? fruiting_days - 1 : 0,
          fruit: rollover ? [] : [{ type: species, amount: 6 }]
        };
        if (scene === 'orchard-picking' || scene === 'orchard-payroll') {
          wiki.wikifyEval("<<generateNPC 1 a>><<saveNPC 0 'deadwood_orchard_worker'>><<endevent>>");
          const stamp = Time.date.timeStamp;
          if (scene === 'orchard-picking') {
            V.Countryside.knowledge.push('berries');
            V.alexFarm.upgrades.irrigatedFields = 9;
            state.irrigation_since = stamp;
            V.per_npc.deadwood_orchard_worker.orchard_shifts = 14;
            Object.assign(state.worker, { hired: true, paid_from: stamp, paid_until: stamp + 604800, pick: true });
            const { berries } = this.countryside;
            Object.assign(berries.state, { day: state.day, known: ['gooseberry'], cleared: [0, 1] });
            for (const index of berries.state.cleared)
              berries.state.plots[index] = { type: 'gooseberry', growth_left: 0, water: 3, ripe: this.countryside.yield(berries.config.crops.gooseberry.harvest_yield.summer) };
          } else Object.assign(state.worker, { hired: true, paid_from: stamp - 604800, paid_until: stamp, auto_renew: true, pick: true });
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
      case 'orchard-varieties': {
        V.Countryside.knowledge.push('berries', 'wine');
        state.clearing.farm.fill(0);
        state.known = Object.keys(species) as OrchardSpecies[];
        state.seed = 'pomegranate';
        state.selected = state.known.indexOf(state.seed);
        state.tool = 'harvest';
        state.farm = state.known.map(type => ({
          species: type,
          growth: species[type].mature_days,
          moisture: moisture_days,
          fertiliser: 0,
          harvests: 0,
          fruiting: 0,
          fruit: [{ type, amount: 12 }]
        }));
        const { berries } = this.countryside;
        V.Countryside.berries.known = Object.keys(berries.config.crops) as Berry[];
        berries.state.selected = berries.known.indexOf('blackcurrant');
        berries.state.cleared = berries.known.map((_, i) => i);
        berries.state.plots = berries.known.map(type => ({ type, growth_left: 0, ripe: this.countryside.yield(berries.config.crops[type].harvest_yield.summer), water: 3 }));
        return 'Deadwood Reblooms Orchard';
      }
      case 'orchard-fig':
        wiki.wikifyEval(`<<generateNPC 1 a>><<set $NPCList[0].name_known to 1>><<saveNPC 0 'deadwood_orchard_regular'>><<endevent>>`);
        state.regular_visits = 2;
        V.location = 'market';
        V.foodstuff.apple.amount = 5;
        return 'Deadwood Reblooms Orchard Regular';
      case 'orchard-vines':
      case 'orchard-grapes':
      case 'orchard-vintage':
      case 'orchard-morning': {
        const grapes = scene !== 'orchard-morning';
        winery.state.installed = true;
        if (grapes) {
          V.foodstuff.red_grapes.amount = V.foodstuff.white_grapes.amount = 0;
          if (scene !== 'orchard-vines') {
            const vine = { growth: orchard.trellis.config.mature_days + fruiting_days, ripe: orchard.trellis.config.yield, moisture: 2 };
            state.vines = { red_grapes: vine, white_grapes: { ...vine } };
          }
          if (scene !== 'orchard-vintage') return 'Deadwood Reblooms Orchard Trellis';
        }
        for (const key of ['deadwood_orchard_worker', 'deadwood_orchard_carrier']) {
          wiki.wikifyEval(`<<generateNPC 1 a>><<saveNPC 0 '${key}'>><<endevent>>`);
        }
        const stamp = Time.date.timeStamp;
        Object.assign(state.worker, { hired: true, paid_from: stamp, paid_until: stamp + 604800, haul: true, pick: true });
        for (const { type, amount } of orchard.market.stock()) if (amount) V.foodstuff[type].amount = 0;
        if (grapes) {
          state.reserve.white_grapes = winery.recipes.white_wine.amount;
        } else {
          V.foodstuff.apple.amount = 140;
          state.reserve.apple = 10;
          state.contract_day = Time.days;
          state.farm_contract = { type: 'apple', amount: 50, ...contracts.quote('apple', 50)!, deadline: Time.days + trade.contract_days, status: 'pending' };
          winery.state.batches.push({ id: winery.state.next_id++, recipe: 'cider', bottles: winery.terms.bottles_per_batch, ready_at: stamp + 3600 });
        }
        Object.assign(winery.state.automation, { ready_at: stamp, bottle: true, recipe: grapes ? 'red_wine' : 'cider' });
        Time.setTime(9, 5);
        orchard.advance();
        return 'Deadwood Reblooms Orchard Winery';
      }
      case 'orchard-ask':
        state.apricot_credit = 'ask';
        return 'Deadwood Reblooms Orchard Alex';
      case 'orchard-grill':
      case 'orchard-supply':
      case 'orchard-reply':
      case 'orchard-week': {
        V.location = 'deadwood_reblooms_robin_shop';
        Object.assign(C.npc.Robin, { init: 1, state: 'active', trauma: 0 });
        V.Romance.robin = clone(orchard.core.get('Romance')!.defaults.state.robin);
        const robin = V.Romance.robin;
        robin.shop = true;
        if (scene !== 'orchard-week') {
          const hour = scene === 'orchard-grill' ? 16 : 19;
          Time.setTime(hour, 0);
          V.robin.locationOverride = { location: 'shop', during: [hour, hour + 1] };
          V.robin.punishment.current = 'none';
          V.robin.hurt.daysLeft = 0;
        }
        orchard.core.get('Romance')!.robin.shop.partnership.agree();
        if (scene === 'orchard-reply') {
          robin.investment.treasury = robin.investment.reserve;
          V.foodstuff.lemon.amount = V.foodstuff.orange.amount = orchard.shop.quantity;
          state.apricot_credit = 'ready';
          state.apricot_servings = 3;
          return 'Deadwood Reblooms Orchard Robin Order';
        }
        if (scene === 'orchard-grill') {
          V.daily.fishing ??= {};
          Object.assign(V.daily.fishing, { baitShopRequest: 'ready', baitShopRequestFish: 'carp' });
          V.foodstuff.carp.amount = 4;
          robin.fish_return = 'shop';
          robin.fish_cooked = true;
          return 'Deadwood Reblooms Robin Fish Offer';
        }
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
      case 'orchard-gooseberry':
        V.foodstuff.gooseberry.amount = winery.recipes.gooseberry_wine.amount;
        winery.state.installed = true;
        return 'Deadwood Reblooms Orchard Winery';
      case 'orchard-wine':
      case 'orchard-fermenting': {
        const { bottles_per_batch: bottles, bottle_cost } = winery.terms;
        const { id, ingredient, amount } = winery.recipes.cider;
        const fermenting = scene === 'orchard-fermenting';
        const ready_at = Time.date.timeStamp + (fermenting ? winery.terms.start_minutes * 60 : 0);
        if (fermenting) V.foodstuff[ingredient].amount = amount;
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
