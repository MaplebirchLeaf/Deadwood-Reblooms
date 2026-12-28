import recipes from '@/assets/Countryside/lessons.json';
import preview from '@/assets/Countryside/debug.json';
import Debug from '../DeadwoodReblooms/Debug';
import type Countryside from '../Countryside';
import OrchardDebug from './Orchard/Debug';
import { subjects } from './Lessons';

const months: Record<string, number> = preview.months;
const gifts: Record<string, string[]> = preview.gifts;
const scenes =
  /^(?:Farm (?:Stock|Cottage|Fields|Rest|Alex Bedroom|Upgrades|Work|Woodland|Kitchen.*)|Farmland|Bait Shop(?: Give Fish| Teach Dish(?: Accept)?)?|School Library|Housekeeping (?:Lesson|Exam)|Coast Path Farmland|Residential Thicket(?: Blackberries)?|Fishing (?:Coast Path|Forest Lake) (?:Minigame Loop|Wait|Catch)|Ocean Breeze|(?:Robin|Eden|Whitney|Kylar|Gwylan|Alex|Sydney) Gifts.*|Avery Gifts(?: 3| Dinner List| End)|Mansion Dining|Deadwood Reblooms (?:Orchard.*|Robin (?:Fish .*|Accounts|Shop(?: Apricot Juice)?)|Farm .*|Crop Seeds|Countryside Lesson|Mushroom Beds|Berry Patch|Cafe Supply))$/;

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
      traits: "<<deadwood-reblooms-debug-countryside 'traits'>>",
      tests: Object.entries(preview.tests)
        .filter(([id]) => {
          if (['orchard-week', 'orchard-reply', 'orchard-supply', 'orchard-grill'].includes(id)) return !!this.countryside.core.get('Romance');
          if (['orchard-morning', 'orchard-vintage', 'orchard-payroll', 'orchard-trapper', 'orchard-funds', 'orchard-deficit'].includes(id)) return !!this.countryside.core.get('Finance');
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
    sample.knowledge.push('bees', 'wine');
    sample.study.berries = 1;
    orchard.winery.installed = true;
    orchard.winery.batches = [{ id: 0, recipe: 'cider', bottles: 8, ready_at: Time.date.timeStamp }];
    orchard.contract_day = Time.days;
    orchard.farm_contract = { type: 'apple', amount: 50, price: 30, bond: 150, deadline: Time.days + 3, status: 'pending' };
    sample.cafe_order = { type: 'honey', amount: 40, price: 100, day: Time.days, deadline: Time.days + 4, status: 'pending' };
    sample.apiary = { flowers: true, hives: [{ settled_at: Time.date.timeStamp - 604800, ripe_at: Time.date.timeStamp - 3600 }] };
    Debug.journal('<<deadwood-reblooms-countryside-journal>>', { Countryside: sample });
  }

  public prepare(scene: string, scope = { module: 'Countryside', passages: scenes }): string {
    Debug.stop();
    Debug.isolate(scope.module, scope.passages);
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
    if (V.worn.face.type.includes('gag')) V.worn.face = clone(setup.clothes.face[0]);
    delete V.nextPassage;
    delete V.nextPassageCheck;
    const month = months[scene] ?? 6;
    const date = new DateTime(Time.year + Number(Time.month >= month), month, 12, 10);
    if (['orchard-year', 'orchard-spring', 'fields-winter', 'gooseberries'].includes(scene)) date.addDays(-date.day);
    if (['avery-dinner', 'gift-Sydney', 'gift-Kylar'].includes(scene)) date.addDays(2 - date.weekDay);
    if (scene === 'soup-exam') date.addDays(5 - date.weekDay);
    if (['orchard-week', 'orchard-funds', 'orchard-deficit'].includes(scene)) date.addDays(7 - date.weekDay);
    Debug.date(date);
    const wiki = this.countryside.core.SugarCube.Wikifier;
    wiki.wikifyEval('<<clotheson>><<dry_full>>');
    Object.assign(C.npc.Alex, { init: 1, state: 'active', love: 60 });
    V.alexFarm.stage = 12;
    V.alexFarm.upgrades.woodland = 1;
    Object.assign(V.alexFarm.assault, { fight: false, happenedWhilePcAway: false, daysUntilNext: 2 });
    if (scene.startsWith('gift-')) {
      const name = scene.slice(5);
      const [location, ...dishes] = gifts[name];
      wiki.wikifyEval(`<<endevent>><<initnpc "${name}">>`);
      Object.assign(C.npc[name], { state: 'active', love: 20, trauma: 0 });
      delete V.daily.giftedFood[name];
      Object.assign(V, { location, outside: Number(location === 'park'), phase: 1 });
      if (name === 'Whitney') V.whitneyromance = 1;
      if (name === 'Gwylan') window.gwylanStatusCheck();
      if (name === 'Kylar') V.kylar.romance = true;
      if (location === 'school') Time.setTime(12, 0);
      for (const dish of dishes) Object.assign(V.foodstuff[dish], { knows_recipe: true, amount: 2 });
      if (name !== 'Alex') wiki.wikifyEval(`<<npc "${name}">><<person1>>`);
      return name + ' Gifts List';
    }
    switch (scene) {
      case 'raspberries':
        wiki.wikifyEval('<<farm_work_update>>');
        Object.assign(V.alexFarm.workday, { alexTask: 'woodland', woodlandTended: 1 });
        return 'Farm Woodland';
      case 'leek-seeds':
        V.plants_known.pushUnique('cabbage');
        V.plants_known.delete('leek');
        return 'Coast Path Farmland';
      case 'blackcurrants':
        V.location = 'residential';
        V.tendingSuccess = true;
        return 'Residential Thicket Blackberries';
      case 'gooseberry-seeds':
        return 'Residential Thicket';
      case 'fields-winter': {
        V.plants_known = ['leek'];
        V.alexFarm.upgrades.irrigatedFields = 2;
        wiki.wikifyEval('<<plots_init "farm" 2 "earth" 2 "large">>');
        V.plots.farm[0].till = 1;
        Object.assign(V.plots.farm[1], { plant: 'leek', stage: 5, till: 1, days: setup.foodstuff.leek.tending!.growth_days });
        return 'Farm Fields';
      }
      case 'sluice':
      case 'sardine':
      case 'gurnard':
      case 'zander':
      case 'turbot':
      case 'carp': {
        const fish = setup.fishing.lootTables.fish[scene === 'sluice' ? 'bream' : scene];
        const coast = !!fish.locations.fishingCoastPath;
        V.location = coast ? 'coast' : scene === 'sluice' ? 'farm' : 'lake';
        V.worn.handheld = clone(setup.clothes.handheld.find((item: { name: string }) => item.name === 'fishing rod'));
        const bait = fish.preferredBait ?? 'bait_worm';
        V.foodstuff[bait].amount = 5;
        V.fishing.currentBait = bait;
        if (scene === 'sluice') {
          V.alexFarm.upgrades.irrigatedFields = 9;
          V.bus = 'fishingDeadwoodSluice';
          wiki.wikifyEval('<<run resetFishingCatchState()>>');
          V.fishingHookedFish = { type: 'bream', size: 28 };
          V.fishing.locationsFound.pushUnique(V.bus);
          wiki.wikifyEval('<<run updateFishRecord("bream", 28, $bus)>>');
          return 'Deadwood Reblooms Farm Sluice';
        }
        wiki.wikifyEval(coast ? '<<run initFishingCoastPath()>>' : '<<run initFishingForestLake()>>');
        V.fishingHookedFish = { type: scene, size: Math.min(fish.maxSize, 48) };
        if (!fish.minigame) {
          V.rng = 1;
          return 'Fishing Coast Path Catch';
        }
        wiki.wikifyEval('<<run fishingMinigameStart($fishingHookedFish.type)>>');
        return coast ? 'Fishing Coast Path Minigame Loop' : 'Fishing Forest Lake Minigame Loop';
      }
      case 'soup-exam': {
        V.location = 'school';
        Time.setTime(14, 40);
        V.housekeeping = 400;
        const level = setup.foodstuff.fish_soup.recipe!.difficulty!;
        for (const [key, { recipe }] of Object.entries(setup.foodstuff)) {
          if (recipe?.ingredients?.length && recipe.difficulty! <= level) V.foodstuff[key].knows_recipe = key !== 'fish_soup';
        }
        return 'Housekeeping Lesson';
      }
      case 'cafe-muffins':
      case 'cafe-pastry':
        Object.assign(V, { location: 'cafe', oceanbreezejob: 1, chef_state: 1, bunstat: 0, chef_sus: 0 });
        for (const dish of scene === 'cafe-muffins' ? ['blackcurrant_muffins', 'cherry_clafoutis'] : ['jam_tarts', 'cheese_leek_tart'])
          Object.assign(V.foodstuff[dish], { knows_recipe: true, amount: 6 });
        return 'Ocean Breeze';
      case 'avery-dinner':
        Time.setTime(21, 0);
        wiki.wikifyEval('<<endevent>><<avery_mansion_init>>');
        Object.assign(V, { location: 'avery_mansion', bus: 'avery_dining', avery_passage: 'Mansion Dining' });
        Object.assign(C.npc.Avery, { init: 1, state: 'active', love: 50, dom: 30 });
        V.dateCount.Avery = 7;
        Object.assign(V.avery_mansion, { food: 'fish_soup', food_last: 'none', date_seen: true, schedule: 'dinner' });
        delete V.daily.giftedFood.Avery;
        delete V.daily.averyIntroRecipe;
        for (const dish of ['fish_soup', 'jam_tarts']) Object.assign(V.foodstuff[dish], { knows_recipe: true, amount: 2 });
        return 'Avery Gifts Dinner List';
      case 'kitchen':
      case 'bait-kitchen':
      case 'soup': {
        const soup = scene !== 'kitchen';
        for (const dish of soup ? ['fish_soup', 'fishcakes'] : Object.keys(recipes)) {
          V.foodstuff[dish].knows_recipe = true;
          const recipe = setup.foodstuff[dish].recipe!;
          for (const ingredient of recipe.ingredients!) V.foodstuff[ingredient].amount = soup ? 4 : 6;
          if (!soup) {
            for (const choices of Object.values(recipe.ingredient_alternatives?.normal ?? {})) {
              for (const ingredient of choices) V.foodstuff[ingredient].amount = 6;
            }
          }
        }
        if (soup) {
          V.foodstuff.carp.amount = 1;
          V.foodstuff.tench.amount = 3;
          V.foodstuff.perch.amount = 1;
          delete V.foodstuff.carp.alternative;
        }
        V.lastRecipeViewed = soup ? 'fish_soup' : 'summer_pudding';
        if (scene === 'bait-kitchen') {
          V.daily.fishing ??= {};
          Object.assign(V.daily.fishing, { baitShopRequest: 'ready', baitShopRequestFish: 'carp' });
          V.options.ingredientsAutoManage = true;
          V.lastRecipeViewed = 'fishcakes';
        }
        return 'Farm Kitchen';
      }
    }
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
    if (scene === 'woodland') {
      V.foodstuff.mushroom.amount = 1;
      state.berries.known.push('blackberry');
      V.alexFarm.stage = 9;
      this.countryside.core.SugarCube.Wikifier.wikifyEval('<<farm_work_update>>');
      V.alexFarm.workday.alexTask = 'woodland';
      return 'Farm Woodland';
    }
    this.countryside.orchard.unlock('farm', true);
    if (scene === 'library' || scene === 'lessons') {
      Weather.set('clear', true, 480);
      V.foodstuff.mushroom.amount = V.foodstuff.wild_honeycomb.amount = 1;
      V.foodstuff.apple.amount = this.countryside.orchard.winery.recipes.cider.amount;
      state.berries.known.push('blackberry');
      V.arousal = 0;
      V.sydneyLeightonConfrontTimer = 1;
      if (scene === 'library') {
        state.study = { mushrooms: 0, bees: 2, berries: 1, wine: 0 };
        return 'School Library';
      }
      this.countryside.core.SugarCube.Wikifier.wikifyEval('<<farm_work_update>>');
      V.alexFarm.workday.alexTask = 'admin';
      V.location = 'alex_cottage';
      return 'Farm Upgrades';
    }
    if (scene === 'winter-woodland') {
      state.knowledge.push('bees', 'berries', 'mushrooms');
      Object.assign(state.mushrooms, { day, found: true });
      Object.assign(state.berries, { day, known: ['blackberry'] });
      V.foodstuff.mushroom.amount = 1;
      return 'Farm Woodland';
    }
    if (scene === 'berries' || scene === 'gooseberries') {
      const type = scene === 'berries' ? 'blueberry' : 'gooseberry';
      const ripe = this.countryside.yield(this.countryside.berries.config.crops[type].harvest_yield.summer);
      state.knowledge.push('berries');
      Object.assign(state.berries, { day, cleared: [0, 1], known: [type] });
      state.berries.plots[0] = { type, growth_left: 0, ripe, water: 3 };
      return 'Deadwood Reblooms Berry Patch';
    }
    if (scene === 'mushrooms') {
      state.knowledge.push('mushrooms');
      Object.assign(state.mushrooms, { day, found: true, plots: [{ type: 'mushroom', growth_left: 0, ripe: 5, water: 3 }] });
      return 'Deadwood Reblooms Mushroom Beds';
    }
    const ripe = scene === 'hives-autumn' ? new DateTime(Time.year, 8, 31, 8).timeStamp : stamp - 3600;
    state.apiary = { flowers: true, hives: [{ settled_at: ripe - 604800, ripe_at: ripe }] };
    if (scene === 'traits') {
      const { terms } = this.countryside.orchard.winery;
      Object.assign(state.orchard.winery, { installed: true, produced: terms.skilled_produced, sold: terms.skilled_sold });
      state.berries.known.push('blackberry');
      state.knowledge.push(...subjects);
      state.apiary.hives[0].harvested = true;
    } else state.knowledge.push('bees');
    if (['hives-pair', 'traits', 'hives-autumn'].includes(scene)) {
      state.apiary.hives.push({ ...state.apiary.hives[0] });
    }
    if (scene === 'cafe') {
      V.location = 'cafe';
      V.chef_state = 1;
      const { honey } = this.countryside.cafe;
      state.cafe_order = { ...honey, day: Time.days, deadline: Time.days + 6, status: 'pending' };
      V.foodstuff.honey.amount = honey.amount;
      return 'Deadwood Reblooms Cafe Supply';
    }
    return 'Deadwood Reblooms Farm Apiary';
  }
}
