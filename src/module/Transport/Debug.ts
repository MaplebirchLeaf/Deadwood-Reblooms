import Debug from '../DeadwoodReblooms/Debug';
import type Transport from '../Transport';

export default class TransportDebug {
  public constructor(private readonly transport: Transport) {}

  private scene = '';

  public incident(load: number) {
    if (!Debug.testing('Transport')) return;
    if (this.scene === 'freight' && load) return 'load';
    if (this.scene === 'road') return 'crates';
    if (this.scene.startsWith('patrol')) return 'police';
  }

  public get drive() {
    if (!Debug.testing('Transport')) return;
    switch (this.scene) {
      case 'ride-night':
      case 'ride-drive':
        return 'park';
      case 'ride-rivals':
      case 'ride-traffic':
        return 'traffic';
      case 'ride-rain':
        return 'spray';
      case 'ride-pair':
        return 'bags';
    }
  }

  public register(): void {
    Debug.register('Transport', {
      title: ['Transport', '交通'],
      traits: "<<deadwood-reblooms-debug-transport 'traits'>>",
      journal: "<<run maplebirch.get('Transport').debug.journal()>>",
      tests: [
        ['Buy a bicycle', '购物中心买车', 'bicycle'],
        ['Buy a motor vehicle', '丰收街车行', 'motors'],
        ['Driving school', '麋鹿街驾校', 'school'],
        ...(this.transport.core.get('Equipment') ? [['Phone · Book a taxi', '手机 · 叫车', 'cab']] : []),
        ['Taxi desk · Register', '出租车 · 司机登记', 'taxi'],
        ['Taxi shift · Fleet car', '出租车 · 车行配车', 'taxi-fleet'],
        ['Taxi shift · Midnight', '出租车 · 私家车夜班', 'taxi-night'],
        ['Driving without a licence · Police check', '无证驾驶 · 警方临检', 'patrol'],
        ['Driving without a licence · Wanted', '无证驾驶 · 遭到通缉', 'patrol-wanted'],
        ['Two identical cars', '同款车分开停放', 'cars'],
        ['Give Robin a lift to school', '开车送罗宾上学', 'ride-school'],
        ['Pick Robin up on Oxford Street', '牛津街接罗宾放学', 'ride-home'],
        ['Give Sydney a lift to the temple', '放学送悉尼去神殿', 'ride-temple'],
        ['Take Robin for a drive', '和罗宾兜风', 'ride-drive'],
        ['Traffic lights', '兜风 · 路口堵车', 'ride-traffic'],
        ['Caught in the rain', '兜风 · 雨天会车', 'ride-rain'],
        ...(this.transport.core.get('Finance')
          ? [
              ['Robin and Sydney · Spilt oranges', '罗宾与悉尼 · 路边的橘子', 'ride-pair'],
              ['Kylar and Sydney · The rear-view mirror', '凯拉尔与悉尼 · 后视镜', 'ride-rivals'],
              ['Avery · Night drive', '艾弗里 · 夜间兜风', 'ride-night']
            ]
          : []),
        ['Ride across midnight', '骑车跨午夜', 'midnight'],
        ['Recover a stranded car', '找回抛锚的车', 'recover'],
        ['Forest trail', '森林骑行', 'forest'],
        ['Moor track', '骑车进荒原', 'moor'],
        ['Spilt crates', '山路上的货箱', 'road'],
        ['Ferry and cabin launch', '栈桥购艇与渡船', 'pier'],
        ['Night crossing', '小艇夜航', 'launch'],
        ['Buy a boat', '船行购船', 'boats'],
        ['Fishing boat and yacht', '海钓船与帆艇', 'fleet-sea'],
        ['Private liner', '私人邮轮', 'liner'],
        ['Fish across midnight', '邮轮海钓跨午夜', 'angling'],
        ['Dining room', '邮轮餐厅', 'dining'],
        ['Galley', '船上厨房', 'galley'],
        ['Swimming pool', '邮轮泳池', 'pool'],
        ['Outer bay · Full cruise', '外湾 · 全航程', 'ship-bay'],
        ['Outer bay · Dolphins', '外湾 · 海豚', 'ship-dolphins'],
        ['Sea chart · Return to camp', '海图 · 重返海岛营地', 'ship-chart'],
        ['Lighthouse · By day', '灯塔 · 白天', 'ship-light'],
        ['Lighthouse · After prison', '灯塔 · 曾入狱的夜航', 'ship-prison'],
        ['Storm · Turn back', '暴风雨 · 强制返航', 'ship-storm'],
        ...(this.transport.core.get('MoreTransformations') ? [['Black ship · Midnight', '黑船 · 午夜目击', 'ship-ghost']] : []),
        ['Invite guests aboard', '邮轮邀约', 'ship-guests'],
        ['Robin and Sydney · Meet Zephyr', '罗宾与悉尼 · 遇见泽菲尔', 'ship-duo'],
        ['Robin and Sydney · Storm', '罗宾与悉尼 · 途中返航', 'ship-duo-storm'],
        ...(this.transport.core.get('MoreTransformations') ? [['Robin and Sydney · Blood moon', '罗宾与悉尼 · 血月遇船', 'ship-duo-ghost']] : []),
        ['Zephyr · First sighting', '泽菲尔 · 海上初遇', 'ship-first'],
        ['Zephyr · Met at the pub', '泽菲尔 · 在走私者酒馆见过', 'ship-pub'],
        ['Zephyr · Crewmate', '泽菲尔 · 当过船员', 'ship-crew'],
        ['Zephyr · Midnight', '泽菲尔 · 午夜交会', 'ship-night'],
        ['Passing freighter', '外湾 · 货轮', 'ship-merchant'],
        ['Smugglers', '外湾 · 走私艇', 'ship-smuggler'],
        ...(this.transport.core.get('Countryside')
          ? [
              ['Service and sell identical pickups', '同款皮卡 · 载货、维修与转卖', 'fleet'],
              ['Deliver fruit to the docks', '农场装车送货', 'freight'],
              ['Damaged fruit', '码头签收 · 部分货损', 'damaged'],
              ['A ruined load', '码头签收 · 全损', 'ruined']
            ]
          : [])
      ].map(([en, cn, scene]) => [en, cn, `<<deadwood-reblooms-debug-transport '${scene}'>>`])
    });
  }

  public journal(): void {
    const sample = clone(this.transport.defaults);
    sample.next_id = this.transport.state.next_id;
    sample.boats = { launch: 'Beach', cutter: 'Mer Pier', yacht: 'Mer Pier', liner: {} };
    Debug.journal('<<deadwood-reblooms-transport-journal>>', { Transport: sample }, () => {
      const { garage } = this.transport;
      garage.add('mountain_bicycle', 'forest:5').condition = 87;
      Object.assign(garage.add('pickup', 'harvest'), { condition: 94, fuel: 27.5 });
      garage.add('pickup', 'farmland');
    });
  }

  public prepare(scene: string): string {
    Debug.stop();
    const { routes, garage, defaults, core } = this.transport;
    this.scene = scene;
    const passages = new RegExp(
      `^(?:Deadwood Reblooms (?:Transport|Orchard).*|Deadwood Reblooms (?:Property (?:Home|Bedroom)|Finance Blackjack(?: Rules)?)|Hospital Arrest Journey|Robin Walk|Robin's Room Entrance|School Front Courtyard|Orphanage|Temple|Sydney Gifts Reconsider|Shopping Centre|Farm Work|Docks|Mer Pier|Beach|Rocks|Sea Rocks|Sea Beach|Rocks Pool|Island(?: .*)?|Balloon (?:Decline|Robin Response)|${routes.passages.join('|')})$`
    );
    const countryside = core.get('Countryside');
    const entry = countryside && ['fleet', 'freight', 'damaged', 'ruined'].includes(scene) ? countryside.debug.prepare('orchard-contract', { module: 'Transport', passages }) : null;
    if (!entry) {
      Debug.isolate('Transport', passages);
      if (countryside?.orchard.state.farm_contract?.freight) countryside.orchard.state.farm_contract = null;
    }
    V.Transport = clone(defaults);
    const street = core.get('StreetLife');
    if (street) V.StreetLife = clone(street.defaults);
    V.drugged = V.drunk = 0;
    core.SugarCube.Wikifier.wikifyEval('<<endevent>><<unbindtemp>><<dry_full>><<exposure>>');
    if (V.exposed > 0) core.SugarCube.Wikifier.wikifyEval('<<upperwear "school shirt">><<lowerwear "school trousers">><<exposure>>');
    if (entry && countryside) {
      V.Transport.school.motor_vehicle.licensed = true;
      const orchard = countryside.orchard.state;
      const order = orchard.farm_contract!;
      if (scene === 'fleet') {
        V.money = 200000000;
        V.id = 1;
        garage.add('pickup', 'harvest');
        garage.add('saloon', 'high');
        const truck = Object.assign(garage.add('pickup', 'harvest'), { condition: 68, fuel: 24 });
        garage.add('pickup', 'farmland');
        V.foodstuff.apple.amount -= order.amount;
        order.freight = { vehicle: truck.id, damaged: 0 };
        return 'Deadwood Reblooms Transport Motors';
      }
      if (scene === 'freight') {
        if (street) {
          street.crew.introduce();
          for (const person of street.crew.members) V.per_npc[person.key].health = 100;
          street.crew.assign('rookie', 'scout');
          street.crew.assign('professional', 'carrier');
          street.crew.grow();
          V.StreetLife.stage = 'done';
        }
        orchard.reserve.apple = 10;
        V.foodstuff.apple.amount += 10;
        garage.add('pickup', 'farmland');
        garage.add('pickup', 'mer');
        garage.add('cargo_bicycle', 'farmland');
        return entry;
      }
      const vehicle = garage.add('pickup', 'mer');
      V.foodstuff.apple.amount -= order.amount;
      order.freight = { vehicle: vehicle.id, damaged: scene === 'ruined' ? order.amount : 8 };
      return 'Docks';
    }
    const ship = scene.startsWith('ship-');
    const midnight = ['midnight', 'taxi-night', 'launch', 'angling', 'ship-night', 'ship-ghost', 'ship-prison'].includes(scene);
    const hour = scene === 'ship-guests' ? 17 : ship ? 14 : scene === 'pier' ? 9 : 10;
    const date = new DateTime(Time.year + 1, 6, 12, midnight ? 23 : hour, scene === 'taxi-night' ? 54 : midnight ? 59 : 0);
    if (scene === 'ship-duo-ghost') Debug.date(new DateTime(Time.year + 1, 7, 31, 19, 15));
    else if (scene.startsWith('ship-duo')) Debug.date(new DateTime(Time.year + 1, 6, 12, scene === 'ship-duo' ? 17 : 18, 30));
    else if (scene === 'ship-guests') Debug.date(date.addDays((9 - date.weekDay) % 7));
    else Debug.date(date.weekDay === 1 ? date.addDays(1) : date);
    Object.assign(V, {
      eventskip: 1,
      eventforced: 0,
      combat: 0,
      possessed: 0,
      exposed: 0,
      exposedRaw: 0,
      stress: 0,
      tiredness: 0,
      money: 200000000,
      id: 1,
      phase: 0
    });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    if (scene === 'cab' || scene.startsWith('taxi')) {
      if (core.get('Equipment')) V.Equipment.phone.owned = true;
      if (scene === 'cab') {
        V.Equipment.phone.threads = { 'Town Taxis': [{ topic: 'number', at: Time.date.timeStamp }] };
        V.Equipment.phone.calls = {};
        return 'Domus Street';
      }
      V.Transport.school.motor_vehicle.licensed = true;
      V.Transport.taxi.registered = scene !== 'taxi';
      if (scene === 'taxi-fleet') return 'Deadwood Reblooms Transport Taxi';
      const night = scene === 'taxi-night';
      garage.add('saloon', night ? 'domus' : 'harvest');
      garage.add('saloon', 'harvest');
      return night ? 'Domus Street' : 'Deadwood Reblooms Transport Taxi';
    }
    if (['liner', 'angling', 'fleet-sea', 'ship-bay'].includes(scene)) {
      V.worn.handheld = clone(setup.clothes.handheld.find((item: { name: string }) => item.name === 'fishing rod'));
      V.foodstuff.baitfish.amount = 10;
      V.fishing.currentBait = 'baitfish';
      V.fishing.autoRebait = true;
    }
    if (ship) return this.cruise(scene);
    if (['boats', 'fleet-sea', 'liner', 'angling', 'dining', 'galley', 'pool'].includes(scene)) {
      V.bus = 'merPier';
      V.money = 350000000;
      if (scene === 'boats') return 'Deadwood Reblooms Transport Boatyard';
      V.Transport.boats = { launch: 'Mer Pier', cutter: 'Mer Pier', yacht: 'Mer Pier', liner: {} };
      if (scene === 'fleet-sea') return 'Deadwood Reblooms Transport Landing';
      if (scene === 'pool') {
        core.SugarCube.Wikifier.wikifyEval('<<upperstrip>><<lowerstrip>><<underupperwear "school swimsuit">><<exposure>>');
        return 'Deadwood Reblooms Transport Pool';
      }
      if (scene === 'dining' || scene === 'galley') {
        if (V.worn.face.type.includes('gag')) core.SugarCube.Wikifier.wikifyEval('<<facestrip>>');
        delete V.per_npc['deadwood-reblooms:liner-cook'];
        if (scene === 'dining') {
          if (countryside) V.foodstuff.sardine_toast.amount = V.foodstuff.tomato_gurnard.amount = 2;
          return 'Deadwood Reblooms Transport Dining';
        }
        if (countryside) {
          for (const food of ['sardine', 'bread', 'lemon', 'gurnard', 'tomato', 'onion', 'vegetable_oil']) V.foodstuff[food].amount = 3;
          V.foodstuff.sardine_toast.knows_recipe = false;
          V.foodstuff.tomato_gurnard.knows_recipe = false;
        }
        return 'Deadwood Reblooms Transport Galley';
      }
      if (scene === 'angling') {
        V.location = 'deadwood_private_liner';
        V.Transport.boats.liner!.cruise = { course: 'bay', due: Time.date.timeStamp + 60 * TimeConstants.secondsPerMinute };
        return 'Deadwood Reblooms Transport Fishing';
      }
      return 'Deadwood Reblooms Transport Deck';
    }
    if (scene === 'pier') return 'Mer Pier';
    if (scene === 'launch') {
      V.Transport.boats.launch = 'Beach';
      return 'Beach';
    }
    if (scene === 'school') return 'Deadwood Reblooms Transport School';
    if (scene === 'bicycle') return 'Deadwood Reblooms Transport Bicycle';
    if (scene.startsWith('patrol')) {
      core.SugarCube.Wikifier.wikifyEval('<<crimeClear "all">>');
      if (scene === 'patrol-wanted') core.SugarCube.Wikifier.wikifyEval('<<crimeUpFlat 1200 "thievery">>');
      V.money = this.transport.price(this.transport.roadside.fine);
      garage.add('saloon', 'domus');
      return 'Domus Street';
    }
    V.Transport.school.motor_vehicle.licensed = true;
    V.Transport.school.motorcycle.licensed = true;
    if (scene === 'traits') {
      V.Transport.driving = 600;
      if (street) Object.assign(V.StreetLife.races, { completed: 1, wins: 1, handicap_wins: 1 });
      garage.add('saloon', 'high');
      return 'High Street';
    }
    if (scene.startsWith('ride-')) return this.ride(scene);
    if (scene === 'motors' || scene === 'recover') {
      if (scene === 'recover') Object.assign(garage.add('saloon', 'farmroad3'), { condition: 0, fuel: 0 });
      return 'Deadwood Reblooms Transport Motors';
    }
    if (scene === 'road') {
      garage.add('pickup', 'farmland');
      return 'Farmland';
    }
    if (scene === 'cars') {
      Object.assign(garage.add('saloon', 'high'), { condition: 74, fuel: 12 });
      garage.add('saloon', 'harvest');
      return 'High Street';
    }
    const point = scene === 'moor' ? 'farmland' : scene === 'forest' ? 'danube' : 'high';
    garage.add('mountain_bicycle', point);
    return routes.passage(point);
  }

  private ride(scene: string): string {
    const { core, garage } = this.transport;
    const sydney = scene === 'ride-temple';
    const name = sydney ? 'Sydney' : 'Robin';
    const hour = scene === 'ride-night' ? 22 : sydney ? 16 : scene === 'ride-school' ? 7 : scene === 'ride-home' ? 15 : 18;
    const day = new DateTime(Time.year, 6, 12, hour, sydney ? 45 : 15);
    Debug.date(day.addDays((9 - day.weekDay) % 7));
    V.loveInterest.primary = name;
    if (sydney) core.SugarCube.Wikifier.wikifyEval('<<npc Sydney>><<person1>>');
    Object.assign(C.npc[name], { init: 1, state: 'active', love: 64, trauma: 0 });
    core.npc.memory(name).delete('deadwood-reblooms:ride');
    V.detention = V.sydneyLate = V.averydate = 0;
    V.englishPlay = 'none';
    V.tutorial = 1;
    V.daily.sydney.punish = 0;
    if (core.get('Finance')) V.Finance.real_estate.outings.plan = null;
    if (scene === 'ride-night') {
      V.auriga_artefact = 'Avery';
      V.averydateattended = 1;
      delete V.avery_injury;
      delete V.avery_fate;
      delete V.avery_mansion;
      Object.assign(V.Finance.company.avery, { business_only: false, date_state: 'none' });
      return this.household(['Avery']);
    }
    if (scene === 'ride-rivals') {
      V.kylar.romance = V.kylar.stockholm = true;
      V.kylar.stalking.inProgress = false;
      Memories.Kylar.add('jealousOfSydney');
      core.get('Finance')!.realEstate.managementFor('danube').sharing = ['Kylar', 'Sydney'];
      return this.household(['Kylar', 'Sydney']);
    }
    if (sydney) {
      V.sydneyromance = 1;
      V.bus = 'schoollibrary';
      V.adultshophelped = 1;
      garage.add('saloon', 'oxford');
      V.sydneySeen.pushUnique('mass');
      V.location = 'school';
      return 'Sydney Gifts Reconsider';
    }
    const romance = core.get('Romance');
    if (romance) V.Romance.robin = clone(romance.defaults.state.robin);
    delete V.robin.locationOverride;
    delete V.robin.reunion.whichToPlay;
    V.robin.hurt.daysLeft = V.robin.punishment.daysLeft = 0;
    V.robin.punishment.current = 'none';
    V.robin.romance = true;
    V.robin.christmas.invitedPcToUnwrap = false;
    V.robin.rent.missedPayments = 0;
    V.daily.robin.wentOnOuting = false;
    if (scene === 'ride-pair') return this.household(['Robin', 'Sydney']);
    if (scene === 'ride-rain') Weather.set('heavyPrecipitation', true, 90);
    if (scene === 'ride-home') {
      garage.add('saloon', 'oxford');
      return 'Oxford Street';
    }
    garage.add('saloon', 'domus');
    if (scene === 'ride-school') return "Robin's Room Entrance";
    core.SugarCube.Wikifier.wikifyEval('<<npc Robin>><<person1>>');
    return 'Robin Walk';
  }

  private household(names: string[]): string {
    const { core, garage } = this.transport;
    const estate = V.Finance.real_estate;
    V.awareness = 400;
    V.awarelevel = 3;
    V.loveInterest.primary = names[0];
    V.loveInterest.secondary = names[1] ?? 'None';
    if (V.loveInterestList) V.loveInterestList = [...names];
    estate.owned.danube = true;
    estate.residents = { danube: names };
    for (const name of names) {
      core.SugarCube.Wikifier.wikifyEval(`<<initnpc '${name}'>><<endevent>>`);
      Object.assign(C.npc[name], { init: 1, state: 'active', love: name === 'Robin' ? 64 : 70, trauma: 0, rage: 0 });
      core.npc.memory(name).delete('deadwood-reblooms:ride');
      core.npc.memory(name).delete('deadwood-reblooms:seafront');
      if (name === 'Sydney') V.sydneyromance = V.adultshophelped = 1;
      if (name !== 'Avery') estate.outings.visits[name] = { property: 'danube', at: 'deadwood_reblooms_home', until: Time.date.timeStamp + 7200 };
    }
    core.get('Finance')!.realEstate.visit('danube');
    garage.add('saloon', 'danube');
    return 'Deadwood Reblooms Property Home';
  }

  private cruise(scene: string): string {
    const { core } = this.transport;
    V.bus = 'merPier';
    V.location = 'deadwood_private_liner';
    V.Transport.boats.liner = {};
    Weather.FogGeneration.setFog(0);
    const duo = scene.startsWith('ship-duo');
    if (scene === 'ship-guests' || duo) {
      const names = ['Robin', 'Sydney', 'Kylar'];
      for (const name of names) {
        core.SugarCube.Wikifier.wikifyEval(`<<initnpc '${name}'>><<endevent>>`);
        Object.assign(C.npc[name], { state: 'active', love: 70, rage: 0, trauma: 0 });
        for (const key of ['deadwood-reblooms:waltz', 'deadwood-reblooms:telescope', 'deadwood-reblooms:heard-zephyr']) core.npc.memory(name).delete(key);
      }
      V.awareness = 400;
      V.awarelevel = 3;
      Object.assign(V.loveInterest, { primary: 'Robin', secondary: 'Sydney', tertiary: 'Kylar' });
      if (V.loveInterestList) V.loveInterestList = names;
      const romance = core.get('Romance');
      if (romance) V.Romance.robin = clone(romance.defaults.state.robin);
      if (core.get('Finance')) V.Finance.real_estate.outings.plan = null;
      if (V.englishPlayDays === 0) V.englishPlayDays = 2;
      delete V.robin.locationOverride;
      V.robin.punishment.current = 'none';
      V.robin.hurt.daysLeft = 0;
      V.robin.romance = V.kylar.romance = true;
      V.kylar.stalking.inProgress = false;
      V.sydneyromance = V.adultshophelped = 1;
      V.daily.sydney.punish = 0;
      V.daily.robin.metPcInBath = true;
      Weather.set('clear', true, 300);
      if (!duo) return 'Deadwood Reblooms Transport Bridge';
    }
    const memory = core.npc.memory('Zephyr');
    for (const key of ['deadwood-reblooms:liner', 'deadwood-reblooms:landing', 'deadwood-reblooms:elin', 'metPcAtSmugglerPub']) memory.delete(key);
    delete V.spear_vessel;
    delete V.pirate_journey;
    delete V.pirate_attack;
    const { courses, bay } = this.transport.sea.config;
    if (duo) {
      V.pirate_rank = V.pirate_intro = 0;
      V.Transport.boats.liner.cruise = { course: 'bay', due: new DateTime(Time.year, Time.month, Time.monthDay, 21, 0).timeStamp, guests: ['Robin', 'Sydney'], ship: 'zephyr' };
      if (scene === 'ship-duo-storm') Weather.set('storm', true, 90);
      return 'Deadwood Reblooms Transport Deck';
    }
    if (scene === 'ship-bay') {
      Weather.set('clear', true, courses.bay.minutes);
      return 'Deadwood Reblooms Transport Bridge';
    }
    if (scene === 'ship-chart') {
      core.SugarCube.Wikifier.wikifyEval('<<island_init>><<set $island.home to "waterfall">><<island_end>>');
      Weather.set('clear', true, 420);
      return 'Deadwood Reblooms Transport Bridge';
    }
    if (scene === 'ship-light' || scene === 'ship-prison' || scene === 'ship-storm') {
      if (scene === 'ship-prison') V.prison_intro = 1;
      else delete V.prison_intro;
      const storm = scene === 'ship-storm';
      const remaining = storm ? courses.light.minutes - 25 : courses.light.minutes / 2;
      V.Transport.boats.liner.cruise = { course: 'light', due: Time.date.timeStamp + remaining * TimeConstants.secondsPerMinute, ship: 'light' };
      if (storm) Weather.set('storm', true, 90);
      return 'Deadwood Reblooms Transport Deck';
    }
    V.pirate_rank = V.pirate_intro = scene === 'ship-crew' ? 1 : 0;
    if (scene === 'ship-pub') memory.add('metPcAtSmugglerPub');
    V.Transport.boats.liner.cruise = {
      course: 'bay',
      due: Time.date.timeStamp + (courses.bay.minutes - bay.find(leg => leg.id === 'channel')!.at) * TimeConstants.secondsPerMinute,
      ship: ({ 'ship-ghost': 'ghost', 'ship-merchant': 'merchant', 'ship-smuggler': 'smuggler', 'ship-dolphins': 'dolphins' } as const)[scene] ?? 'zephyr'
    };
    return 'Deadwood Reblooms Transport Deck';
  }
}
