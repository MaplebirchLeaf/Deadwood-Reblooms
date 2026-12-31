import { contents } from './Carry';
import Debug from '../DeadwoodReblooms/Debug';
import Animal from '../MoreTransformations/Animal';
import type Equipment from '../Equipment';

export default class EquipmentDebug {
  public constructor(private readonly equipment: Equipment) {}

  public init(): void {
    maplebirch.tool.macro.after(
      'wardrobeExits',
      function () {
        if (Debug.testing('Equipment.outfits')) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-debug-outfits>>');
      },
      ':storyinit'
    );
    // 只在测试中省去等裁缝的时间。回到衣柜仍由原版领取。
    maplebirch.dynamic.State.add('append', 'deadwood-reblooms-debug-repair', {
      extra: { passage: ['Wardrobe Repair Crate Result'] },
      cond: () => Debug.testing('Equipment'),
      action: () => {
        V.wardrobeRepair.timeLeft = 0;
      }
    });
  }

  public prepare(scene: string): string {
    Debug.stop();
    const outfits = scene === 'outfits';
    if (outfits) Debug.isolate('Equipment.outfits', /^(Wardrobe|Robin Trick Hall)$/);
    else
      Debug.isolate(
        'Equipment',
        /^(Wardrobe(?: Repair Crate(?: Result)?)?|School Lockers|Bailey's Office|Bailey Rent Reclaim|Domus Street|Forest Apple Pick|Science Classroom(?: Study)?|Mer Pier|Fishing Pier.*|Fishing Whitney Decline Game Fight Finish|Gwylan Talk Clothes Halloween [2-5])$/
      );
    maplebirch.SugarCube.Wikifier.wikifyEval('<<tryOnInit>>');
    Object.assign(V, { combat: 0, leftarm: 0, rightarm: 0, possessed: 0, eventforced: 0, eventskip: 1, outside: 0, location: 'home', lastWardrobeSlot: 'handheld', wardrobe_location: 'wardrobe' });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    for (const slot of ['handheld', 'handheld_left']) V.carried[slot] = clone(setup.clothes[slot][0]);
    const { hands } = this.equipment;
    if (outfits) {
      Debug.date(new DateTime(Time.year, 10, 31, 18));
      V.robin.halloween.costumeWorn = 'ghost';
      V.purity = 500;
      for (const slot of Object.keys(V.worn)) {
        if (['upper', 'lower', 'head', 'face', 'neck', 'handheld', 'handheld_left'].includes(slot) || V.worn[slot].type.includes('holy')) V.worn[slot] = clone(setup.clothes[slot][0]);
      }
      V.lastWardrobeSlot = 'upper';
      V.wardrobeDefaults.showExtraInfo = true;
      if (maplebirch.get('MoreTransformations')) {
        V.settings.transformAnimalEnabled = true;
        if (V.Breakthroughs) V.Breakthroughs.traits.deviancy = false;
        for (const [id, charms] of Object.entries(Animal.charms)) {
          maplebirch.char.transformation.setTransform(id, 0);
          V.maplebirch.transformation[id].build = 4;
          for (const [slot, name] of Object.entries(charms)) maplebirch.SugarCube.Wikifier.wikifyEval(`<<${slot}send "${name}" "wardrobe">>`);
        }
      }
      maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-debug-dress>>');
      return 'Wardrobe';
    }
    const make = (name: string, colour?: string, wear = 0) => {
      const item = clone(setup.clothes.handheld.find((entry: { name: string }) => entry.name === name));
      if (colour) item.colour = colour;
      if (item.accessory_colour_options.length) item.accessory_colour = item.accessory_colour_options[0];
      if (item.pattern_options?.length) item.pattern = item.pattern_options[0];
      item.integrity -= wear;
      return item;
    };
    if (scene === 'relics') {
      const blessed = () => Object.assign(make('cane', 'teal', 7), { deadwood_reblooms_blessed: true });
      const bag = make('backpack', 'blue');
      bag[contents] = [make('cane', 'teal'), blessed()];
      hands.hold('handheld', bag);
      hands.hold('handheld_left', clone(setup.clothes.handheld_left[0]));
      hands.refresh();
      V.Equipment.pockets = [blessed(), make('cane', 'teal')];
      V.wardrobe.handheld_left = [];
      V.wardrobe.handheld = [make('spear of Virgo'), blessed(), make('cane', 'teal')];
      return 'Wardrobe';
    }
    if (scene === 'packs' || scene === 'forage') {
      const blue = make('hiking backpack', 'blue', 35);
      blue[contents] = [make('paper fan', 'pink', 3)];
      hands.hold('handheld', blue);
      hands.hold('handheld_left', clone(setup.clothes.handheld_left[0]));
      hands.refresh();
      V.Equipment.pockets = [];
      V.wardrobe.handheld_left = [];
      if (scene === 'forage') {
        V.tendingSuccess = true;
        V.location = 'forest';
        V.outside = 1;
        return 'Forest Apple Pick';
      }
      const red = make('hiking backpack', 'red', 72);
      red[contents] = [make('feather duster')];
      const black = make('tactical backpack', 'black', 49);
      black[contents] = [make('umbrella', 'red', 10)];
      V.wardrobe.handheld = [red, black, make('tactical backpack', 'green'), make('umbrella', 'blue', 5)];
      return 'Wardrobe';
    }
    const red = make('umbrella', 'red', 20);
    const bag = make('backpack', 'blue');
    bag[contents] = [make('paper fan', 'pink')];
    const rod = make('fishing rod');
    V.Equipment.pockets = [make('balloon', 'purple')];
    V.wardrobe.handheld_left = [];
    if (['reclaim', 'repair', 'costume', 'loan'].includes(scene)) {
      bag.integrity = 63;
      bag[contents][0].integrity = 28;
    }
    if (scene === 'reclaim' || scene === 'repair' || scene === 'costume') {
      const spare = make('backpack', 'red', 78);
      rod.integrity = 37;
      spare[contents] = [rod];
      if (scene === 'costume') {
        maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>><<npc Gwylan>><<person1>>');
        V.location = 'forest_shop';
        V.phase = 0;
        V.carried.handheld = spare;
        hands.hold('handheld', red);
        hands.hold('handheld_left', bag);
        hands.refresh();
        return 'Gwylan Talk Clothes Halloween 2';
      }
      V.money = 600000;
      V.wardrobe.handheld = [spare, bag];
      hands.hold('handheld', red);
      hands.hold('handheld_left', make('naked'));
      hands.refresh();
      if (scene === 'repair') {
        V.wardrobeReturnLink = 'Wardrobe';
        V.crateContents = 'damaged';
        return 'Wardrobe Repair Crate';
      }
      Time.setTime(8, 0);
      Object.assign(V.bailey.rent, { amount: 50000, daysUntilDue: 3, timesRaised: 3, confiscation: null });
      V.daily.bailey.timesPcVisitedOffice = 0;
      window.baileyConfiscationApply({ items: window.baileyConfiscationPool().clothing.filter(item => item.name === 'backpack') });
      return "Bailey's Office";
    }
    V.wardrobe.handheld = [make('umbrella', 'blue', 5), make('backpack', 'red', 10), make('pom poms', 'red')];
    const fishing = scene === 'fish' || scene === 'drop';
    const umbrella = scene === 'rain' || scene === 'locker';
    hands.hold('handheld', umbrella || fishing ? bag : red);
    hands.hold('handheld_left', umbrella ? red : fishing ? rod : bag);
    if (!fishing) V.Equipment.pockets.push(rod);
    hands.refresh();
    if (scene === 'loan') {
      V.location = 'pier';
      maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>><<run initFishingPier()>><<npc Whitney>><<person1>>');
      Object.assign(V, { enemyhealth: 5, enemyarousal: 0, enemyarousalmax: 100, pain: 105, willpowerpain: 0 });
      return 'Fishing Whitney Decline Game Fight Finish';
    }
    if (scene === 'rain') {
      Weather.set('heavyPrecipitation', true, 90);
      return 'Domus Street';
    }
    if (scene === 'school' || scene === 'locker') {
      let date = new DateTime(Time.year, 9, 12, 8);
      date = date.addDays((9 - date.weekDay) % 7);
      Debug.date(date);
      maplebirch.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">>');
      if (scene === 'locker') {
        V.autoLockerEnabled = false;
        for (const slot of ['handheld', 'handheld_left']) V.store[slot] = [];
        return 'School Lockers';
      }
      return 'Science Classroom';
    }
    if (fishing) {
      V.foodstuff.bait_worm.amount = 4;
      V.fishing.currentBait = 'bait_worm';
      if (scene === 'drop') {
        V.clothingrebuy = 0;
        return 'Fishing Pier Swarm Let Go';
      }
      return 'Mer Pier';
    }
    if (scene === 'bag') {
      hands.swap();
      V.wardrobe.handheld.push(make('messenger bag', 'brown'), make('gym bag', 'blue'), make('luggage', 'black'), make('vintage suitcase', 'brown'));
      V.wardrobe.handheld[1][contents] = [make('feather duster')];
    }
    return 'Wardrobe';
  }
}
