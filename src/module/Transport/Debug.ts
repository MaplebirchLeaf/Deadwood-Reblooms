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

  public journal(): void {
    const sample = clone(this.transport.defaults);
    sample.next_id = this.transport.state.next_id;
    sample.boats = { launch: 'Beach', cutter: 'Mer Pier', yacht: 'Mer Pier', liner: {} };
    Debug.journal('Transport', { Transport: sample }, () => {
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
    Debug.partners(...names);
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
      Debug.partners(...names);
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
