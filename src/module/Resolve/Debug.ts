import Debug from '../DeadwoodReblooms/Debug';

export default class ResolveDebug {
  public static prepare(scene: string): string {
    Debug.stop();
    const exercise: Record<string, RegExp> = {
      swim: /^(?:Swimming Lesson|Deadwood Reblooms Swimming)\b/,
      sea: /^Sea(?: Beach| Rocks| Docks| Cliffs)?$/,
      farm: /^Farm (?:Work|Border|Chickens|Yard|Tending|Clearing|Stables|Rest|Fields|Pigs|Cattle|Horses|Dogs|Perimeter)\b/,
      fields: /^Farm (?:Fields|Work)$/,
      chase: /^Street Stalk(?: Finish)?$/
    };
    const rest: Record<string, RegExp> = {
      rest: /^(Bedroom|Bed|Sleep.*)$/,
      nap: /^Orphanage Loft Reading Nook(?: 2)?$/,
      island: /^Island(?:er)?\b/,
      tower: /^(?:Bird (?:Tower|Hunt)|Deadwood Reblooms Bird ?Tower)\b/,
      livestock: /^Livestock\b/,
      asylum: /^Asylum\b/
    };
    Debug.isolate(
      'Resolve',
      exercise[scene] ??
        rest[scene] ??
        /^(Bedroom|Bed|Park|Park Run|Kitchen|Soup Kitchen|Sleep.*|Canteen.*|Robin's Lemonade.*|Deadwood Reblooms Sydney Lunch|Hospital Foyer|Deadwood Reblooms Hospital (?:Consultation|Treatment))$/,
      undefined,
      ['Harper', 'Mason', 'Alex', 'Great Hawk', 'Remy']
    );
    Object.assign(V, { combat: 0, possessed: 0, eventforced: 0, stress: 0, eventskip: 1, money: 5000, leftarm: 0, rightarm: 0, outside: 0 });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    Object.assign(V.Resolve, maplebirch.get('Resolve')!.defaults, { satiety: 180, hydration: 120 });
    V.worn.face = clone(setup.clothes.face[0]);
    if (exercise[scene]) return this.exercise(scene);
    if (rest[scene]) return this.rest(scene);
    if (scene.startsWith('stats_')) {
      Time.setTime(15, 0);
      Object.assign(V, { physique: 8000, athletics: 500, moorLuck: 0, tiredness: 200 });
      Object.assign(V.Resolve, { satiety: 900, hydration: 900 });
      if (scene === 'stats_warm') Object.assign(V.Resolve, { strain: 1800, warm_until: Time.date.timeStamp + 3600 });
      if (scene === 'stats_hunger') Object.assign(V.Resolve, { satiety: 0, deficit: 1650 });
      if (scene === 'stats_sore') V.Resolve.strain = 14400;
      maplebirch.once(':passageend', () => {
        maplebirch.SugarCube.Wikifier.wikifyEval("<<overlayReplace 'characteristics'>>");
        document.querySelector('#customOverlayContent .characteristics-display')?.scrollIntoView({ block: 'start' });
      });
      return 'Bedroom';
    }
    if (scene.startsWith('clinic_')) {
      if (scene === 'clinic_fever') Time.setTime(23, 40);
      else Time.setTime(11, 15);
      Object.assign(V, { tiredness: 500, arousal: 0, pain: 0 });
      maplebirch.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">><<feetwear "school shoes">>');
      if (scene === 'clinic_fever') Object.assign(V.Resolve, { hydration: 0, dehydration: 200, chill: 8 });
      if (scene === 'clinic_cold') V.Resolve.chill = 4;
      if (scene === 'clinic_food') Object.assign(V.Resolve, { satiety: 0, deficit: 1750 });
      if (scene === 'clinic_stomach') Object.assign(V.Resolve, { satiety: 1000, stomach: 14400 });
      if (scene === 'clinic_sore') V.Resolve.strain = 14400;
      return 'Hospital Foyer';
    }
    if (scene === 'run' || scene === 'nourished') {
      Time.setTime(15, 0);
      Object.assign(V.Resolve, { satiety: 950, hydration: 950, weight: scene === 'run' ? 1500 : 0 });
      Object.assign(V, { leftleg: 0, rightleg: 0, tiredness: 0 });
      maplebirch.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">><<feetwear "school shoes">>');
      return 'Park';
    }
    if (scene === 'school') {
      const day = new DateTime(Time.year, 9, 12, 12, 20);
      Debug.date(day.addDays((10 - day.weekDay) % 7));
      V.daily.school.lunchEaten = 0;
      V.schoolstate = 'lunch';
      maplebirch.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">>');
      return 'Canteen';
    }
    if (scene === 'lemonade') {
      Debug.date(new DateTime(Time.year, 7, 11, 12));
      maplebirch.SugarCube.Wikifier.wikifyEval('<<initnpc "Robin">>');
      V.robin.hurt.daysLeft = 0;
      return "Robin's Lemonade";
    }
    const night = scene === 'cold' || scene === 'fever' || scene === 'overeating';
    Time.setTime(night ? 23 : 7, night ? 50 : 10);
    if (night || scene === 'stomach') V.tiredness = C.tiredness.max / 2;
    if (scene === 'cold' || scene === 'fever') {
      V.Resolve.chill = scene === 'fever' ? 7 : 4;
      V.foodstuff.lemonade.amount = 2;
    } else if (scene === 'journal') {
      for (const key of ['apple', 'bread', 'lemonade', 'turnip_soup', 'bottle_of_milk', 'blueberry_porridge', 'lemon', 'chips', 'red_wine']) if (V.foodstuff[key]) V.foodstuff[key].amount = 3;
    } else if (scene === 'hungry') {
      Object.assign(V.Resolve, { satiety: 0, hydration: 550, deficit: 1600 });
      return 'Kitchen';
    } else if (scene === 'stomach') {
      Object.assign(V.Resolve, { satiety: 1000, hydration: 850, stomach: 4 * 3600 });
    } else if (scene === 'overeating') {
      Object.assign(V.Resolve, { satiety: 920, hydration: 750, weight: 1400, excess: 150 });
      V.foodstuff.roast_dinner.amount = 1;
    }
    if (scene === 'journal' || scene === 'overeating') {
      maplebirch.once(':passageend', () => {
        maplebirch.SugarCube.Wikifier.wikifyEval("<<overlayReplace 'journal'>>");
        const products = document.getElementById('journalInv')?.closest('details');
        if (products) {
          products.open = true;
          products.scrollIntoView({ block: 'center' });
        }
      });
    }
    return scene === 'breakfast' ? 'Kitchen' : 'Bedroom';
  }

  private static rest(scene: string): string {
    const wiki = maplebirch.SugarCube.Wikifier;
    const morning = scene === 'livestock' || scene === 'asylum';
    const day = new DateTime(Time.year, 9, 12, morning ? 6 : 22);
    Debug.date(day.addDays(7 - day.weekDay));
    Object.assign(V, { tiredness: 1400, pain: 0, arousal: 0, trauma: 0, nightmares: 0, drunk: 0, location: 'home', bus: 'home' });
    Object.assign(V.Resolve, { satiety: 700, hydration: 700, strain: 14400, stomach: 4500 });
    Weather.BodyTemperature.set(37);
    if (scene === 'rest') {
      Object.assign(V.Resolve, { chill: 7, deficit: 1600, excess: 600 });
      return 'Bedroom';
    }
    if (scene === 'nap') {
      V.tiredness = 1750;
      delete V.daily.reading_nook;
      return 'Orphanage Loft Reading Nook';
    }
    if (scene === 'island') {
      wiki.wikifyEval('<<island_init>>');
      Object.assign(V.island, { home: 'rocky_hillock', walnut: 2, walnut_dried: 2 });
      V.hunger = 900;
      return 'Island';
    }
    if (scene === 'tower') {
      wiki.wikifyEval('<<initnpc "Great Hawk">><<bird_init>>');
      Object.assign(V, { syndromebird: 0, hunger: 900 });
      Object.assign(V.bird, { timer: 600, lock: 0 });
      return 'Bird Tower';
    }
    wiki.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">><<feetwear "school shoes">><<exposure>>');
    if (scene === 'livestock') {
      Object.assign(V, { location: 'farm', bus: 'livestock', hunger: 200 });
      wiki.wikifyEval('<<livestock_init>>');
      V.livestock.winter.active = false;
      V.livestock.seen.pushUnique('grass');
      V.daily.remy.pcSawBridlingHorse = true;
      V.daily.earSlime.grassEating = true;
      return 'Livestock Cell';
    }
    Object.assign(V, { location: 'asylum', asylum: 1, asylumintro: 1, asylumstatus: 50, asylumbound: 0, suspicion: 20 });
    V.daily.earSlime.asylum = true;
    return 'Asylum';
  }

  private static exercise(scene: string): string {
    const wiki = maplebirch.SugarCube.Wikifier;
    Object.assign(V, { tiredness: 150, arousal: 0, trauma: 0, leftleg: 0, rightleg: 0, physique: 6800 });
    Object.assign(V.Resolve, { satiety: 700, hydration: 700 });
    Weather.BodyTemperature.set(37);
    if (scene === 'swim' || scene === 'sea') {
      const lesson = new DateTime(Time.year, 9, 12, 14);
      Debug.date(scene === 'sea' ? new DateTime(Time.year, 7, 3, 23, 45) : lesson.addDays((9 - lesson.weekDay) % 7));
      Object.assign(V, { swimmingskill: 400, swimall: 0, swimnudecounter: 0, sea: 0, seaswim: 0, phase: 0 });
      wiki.wikifyEval('<<upperstrip>><<lowerstrip>><<underupperwear "school swimsuit">><<exposure>>');
      if (scene === 'sea') return 'Sea Beach';
      Object.assign(V, { schoolstate: 'fifth', poolroomstate: 'own' });
      wiki.wikifyEval('<<initnpc "Mason">>');
      return 'Swimming Lesson';
    }
    wiki.wikifyEval('<<endevent>><<upperwear "school shirt">><<lowerwear "school trousers">><<feetwear "school shoes">><<dry_full>><<exposure>>');
    if (scene === 'chase') {
      Time.setDate(new DateTime(Time.date.midnight.timeStamp + TimeConstants.secondsPerDay - 19));
      Object.assign(V, { athletics: 1000, bus: 'domus', location: 'town', outside: 1, molestationstart: 1 });
      wiki.wikifyEval('<<generate1>><<person1>>');
      return 'Street Stalk';
    }
    Debug.date(new DateTime(Time.year, 7, 3, 9));
    Object.assign(C.npc.Alex, { init: 1, state: 'active', love: 10 });
    Object.assign(V.alexFarm, { stage: scene === 'fields' ? 9 : 4, clearingLeft: 6 });
    Object.assign(V.alexFarm.assault, { fight: false, happenedWhilePcAway: false, daysUntilNext: 2 });
    delete V.alexFarm.workday;
    Object.assign(V.daily.alexFarm, { workEventPlayed: true, minutesTowardsWage: 0 });
    if (scene === 'fields') {
      V.tending = 800;
      wiki.wikifyEval('<<fields_init>>');
      for (const bed of V.plots.farm.slice(0, 3)) Object.assign(bed, { plant: 'turnip', stage: 1, till: 1, water: 0 });
      return 'Farm Fields';
    }
    wiki.wikifyEval('<<farm_work_update>>');
    Object.assign(V.alexFarm.workday, { alexTask: 'clearing', yardCleared: false, cropsTended: 0, borderChecked: false, chickensOut: 1, chickensFed: false, minutesWorked: 0 });
    return 'Farm Work';
  }
}
