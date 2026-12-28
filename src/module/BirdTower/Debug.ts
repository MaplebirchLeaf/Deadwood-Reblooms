import Debug from '../DeadwoodReblooms/Debug';
import type BirdTower from '../BirdTower';
import { BIRD_TOWER_FLEDGLING_AGE, BIRD_TOWER_FLIGHT_AGE, type HawkChild, type BirdTowerTrait } from './Growth';

const scenes = /^(?:Bird (?:Tower|Hunt)(?: .*)?|Deadwood Reblooms BirdTower .*|Childrens Home|Children Activity Events)$/;

export default class BirdTowerDebug {
  public constructor(private readonly tower: BirdTower) {}

  public register(): void {
    Debug.register('BirdTower', {
      title: ['Bird Tower', '高塔扩展'],
      journal: "<<run maplebirch.get('BirdTower').debug.journal()>>",
      traits: "<<deadwood-reblooms-debug-birdtower 'traits'>>",
      tests: [
        ['Feed the chicks', '喂小鹰', 'feed'],
        ['Great Hawk · Milk at the pool', '巨鹰 · 池边的乳汁', 'milk'],
        ['Rain at the tower', '雨中的高塔', 'rain'],
        ['Build a windbreak', '搭建挡风栖台', 'build'],
        ['Care at the windbreak', '栖台照料与代喂', 'windbreak'],
        ['First moult', '雏鸟换羽', 'moult'],
        ['First flight', '初飞', 'flight'],
        ['First hunt', '初猎', 'hunt'],
        ['An intruder at the nest', '出猎时有鹰袭巢', 'intruder'],
        ['Chicks from different broods', '多窝雏鸟与分巢', 'broods'],
        ['Build a new nest', '搭建新巢', 'nest'],
        ['Meet an orphaned chick', '荒原上的孤雏', 'orphan'],
        ['Hunt with your adopted chick', '带收养的小鹰出猎', 'party'],
        ['Ambush on the pillar', '石柱伏击', 'ambush'],
        ['The ring in the old nest', '旧巢里的戒指', 'ring'],
        ['Return from a solo hunt', '小鹰独自出猎归来', 'return']
      ].map(([en, cn, scene]) => [en, cn, `<<deadwood-reblooms-debug-birdtower '${scene}'>>`])
    });
  }

  public journal(): void {
    const sample = clone(this.tower.defaults);
    sample.nest.windbreak = 'planned';
    sample.ring.hint = 1;
    const childRecords = ['grow_hint_subadult', 'grow_hint_immature'].map(hint => ({ species: 'hawk', bornDate: Time.date.timeStamp, development: { location: 'tower', [hint]: 1 } }));
    Debug.journal('<<deadwood-reblooms-birdtower-journal>>', { BirdTower: sample, bird: { upgrades: { otherNest: 0 } }, childRecords });
  }

  private child(name: string, gender: string, features: Record<string, unknown>, trait: BirdTowerTrait, days: number, location: string): number {
    const date = new DateTime(Time.date).addDays(-days);
    const bornDate = date.timeStamp;
    const deliveredDate = date.addDays(-28).timeStamp;
    const pregnancyId = pushPregnancyRecord({
      carrier: 'unknown hawk',
      carrierSpecies: 'hawk',
      donor: 'unknown hawk',
      donorSpecies: 'hawk',
      conceivedDate: date.addDays(-14).timeStamp,
      conceivedLocation: 'unknown',
      orifice: 'vagina',
      deliveredDate,
      deliveredLocation: 'unknown',
      hatchDelay: 0,
      layCare: 0
    });
    const id = pushChildRecord({ pregnancyId, species: 'hawk', name, gender, features, bornDate });
    const child = V.childRecords![id] as HawkChild;
    beginRearing(child, location, 'unknown');
    if (days >= BIRD_TOWER_FLIGHT_AGE) child.development.trait = trait;
    this.tower.growth.init(child, Time.date.timeStamp);
    return id;
  }

  public prepare(scene: string): string {
    Debug.stop();
    Debug.isolate('BirdTower', scenes, undefined, ['Great Hawk']);
    Debug.date(new DateTime(Time.year + 1, 6, 12, scene === 'nest' ? 13 : 8));
    const { Wikifier } = maplebirch.SugarCube;
    Wikifier.wikifyEval('<<endevent>><<initnpc "Great Hawk">><<bird_init>>');
    Object.assign(V, {
      BirdTower: clone(this.tower.defaults),
      childRecords: [],
      pregnancies: [],
      location: 'tower',
      outside: 0,
      eventskip: 1,
      combat: 0,
      eventforced: 0,
      possessed: 0,
      stress: 0,
      tiredness: 0,
      hunger: 0,
      syndromebird: 1,
      birdFly: 1,
      harpy: 6,
      plucked: 0
    });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    delete V.orphanHawkChildId;
    Object.assign(V.daily, { childrenHomeEvent: ['tower', 'otherNest'], childInteractions: [], hawkUnfertilisedEggs: true, birdBabyFeed: false });
    delete V.childSelected;
    delete V.birdPerch;
    Object.assign(C.npc['Great Hawk'], { state: 'active', love: 100 });
    Object.assign(V.bird, { state: 'home', timer: 240, clean: 100, lock: 0 });
    Object.assign(V.bird.hunts, { unlocked: true, lurkers: true, materials: true, valuables: true });
    Object.assign(V.bird.upgrades, { tools: 1, tarp: 1 });
    Object.assign(V.bird.materials, { wood: 8, fabric: 8, sticks: 16, leaves: 16, feathers: 16, leather: 16, lurkers: 6 });
    Wikifier.wikifyEval('<<bird_schedule>>');
    if (['hunt', 'party', 'orphan'].includes(scene)) Wikifier.wikifyEval('<<npc "Great Hawk">><<person1>>');
    const { seen, nest, hunt } = this.tower.state;
    const features = { size: 'normal', eyeColour: 'amber', hairColour: 'brown', skinColour: 'light', monster: resolveIfNamedBeastIsMonster('greathawk') ? 'monster' : 0 };
    if (scene === 'orphan' || scene === 'ring') {
      Object.assign(V, { location: 'moor', outside: 1, moor: 40 });
      Object.assign(V.bird.hunts, { duo: scene === 'orphan', loot: { lurkers: 1 }, lootAmount: 1, weight: 0, goal: 'lurkers', direction: 'north', distanceNorth: 4, distanceEast: 0, timer: 60 });
      if (scene === 'orphan') {
        const date = new DateTime(Time.date).addDays(-72);
        V.orphanHawkPreview = { gender: 'f', features, hatchedDate: date.timeStamp, laidDate: date.addDays(-28).timeStamp, conceivedDate: date.addDays(-14).timeStamp };
        return 'Bird Hunt Chick Approach';
      }
    }
    const other = ['traits', 'party', 'ring', 'return', 'ambush'].includes(scene);
    if (scene === 'broods') {
      V.bird.upgrades.otherNest = 1;
      const older = this.child(lanSwitch('Ash', '小灰'), 'm', { ...features }, 'clever', 130, 'otherNest');
      const hunter = this.child(lanSwitch('Fern', '小蕨'), 'f', { ...features }, 'sympathy', 91, 'tower');
      const younger = this.child(lanSwitch('Pip', '小栗'), 'f', { ...features }, 'dominant', 35, 'tower');
      Object.assign(V.childRecords![older].development, { activity: 'hunting', timer: 30, hunt_loot: 'wood' });
      V.childRecords![hunter].development.grow_hint_immature = 1;
      V.childRecords![younger].development.grow_hint_fledgling = 1;
      seen.subadult = seen.fledgling = true;
      return 'Bird Tower';
    }
    let days = other || scene === 'hunt' || scene === 'nest' ? 90 : 12;
    if (scene === 'moult') days = BIRD_TOWER_FLEDGLING_AGE;
    if (scene === 'flight') days = BIRD_TOWER_FLIGHT_AGE;
    const id = this.child(lanSwitch('Pip', '小栗'), 'f', features, 'clever', days, other ? 'otherNest' : 'tower');
    const chick = V.childRecords![id].development;
    if (scene === 'milk') {
      Object.assign(V, { lactating: 1, milk_amount: 100, milk_volume: 100, arousal: 0 });
      V.settings.breastFeedingEnabled = true;
      V.pregnancyStats.childBreastfedInteractions = 1;
      delete V.parasite.nipples.name;
      delete V.parasite.breasts.name;
      Wikifier.wikifyEval('<<setTowerTemp "water">><<npc "Great Hawk">><<person1>><<strip>>');
      return 'Deadwood Reblooms BirdTower Masturbation Help Accept';
    }
    if (other) V.bird.upgrades.otherNest = 1;
    if (scene === 'feed' || scene === 'ring') this.child(lanSwitch('Ash', '小灰'), 'm', { ...features }, 'sympathy', 40, 'tower');
    if (scene === 'party' || scene === 'ring') {
      V.orphanHawkChildId = id;
      chick.adoptedDate = Time.date.timeStamp;
      if (scene === 'party') return 'Bird Hunt Start Alone';
      seen.orphan_nest = true;
      V.museumAntiques!.antiques.antiquegoldring = 'notFound';
      hunt.ids = [id];
      hunt.leader = id;
      Wikifier.wikifyEval('<<childSelect $orphanHawkChildId>>');
      return 'Deadwood Reblooms BirdTower Hunt OrphanHawk Nest';
    }
    switch (scene) {
      case 'moult':
        chick.grow_hint_fledgling = 1;
        break;
      case 'ambush':
        hunt.ids = [id];
        hunt.leader = id;
        Object.assign(V.bird.hunts, { duo: false, goal: 'materials', loot: {}, lootAmount: 0, weight: 0, direction: 'south', distanceNorth: -3, distanceEast: 3, timer: 20 });
        return 'Deadwood Reblooms BirdTower Hunt Event';
      case 'traits':
        seen.subadult = seen.immature = true;
        return 'Deadwood Reblooms BirdTower Childrens Home';
      case 'feed':
        Object.assign(chick, { activity: 'beg', activityDay: Time.days, activityHour: Time.hour });
        V.exitPassage = 'Bird Tower';
        return 'Childrens Home';
      case 'intruder':
        V.bird.trespasser = true;
        V.dateCount.GreatHawkHunts = 20;
        Object.assign(V.bird.hunts, { duo: true, loot: {}, lootAmount: 0, weight: 0, goal: 'materials', direction: 'east', distanceNorth: 0, distanceEast: 4, timer: 60 });
        V.eventPoolOverride = 'babyhawk_hunt_trespasser';
        return 'Bird Hunt Event';
      case 'rain':
        Weather.set('heavyPrecipitation', true, 90);
        break;
      case 'build':
        nest.windbreak = 'planned';
        return 'Bird Tower Build';
      case 'windbreak':
        nest.windbreak = 'built';
        Weather.set('heavyPrecipitation', true, 90);
        return 'Deadwood Reblooms BirdTower Windbreak';
      case 'flight':
        chick.grow_hint_subadult = 1;
        return 'Bird Tower Perch';
      case 'hunt':
        seen.subadult = true;
        chick.grow_hint_immature = 1;
        return 'Bird Tower Hunt Ask';
      case 'nest':
        V.housekeeping = 300;
        return 'Bird Tower Build';
      case 'return':
        Object.assign(chick, { activity: 'hunting', timer: 0, hunt_loot: 'wood' });
        break;
    }
    return 'Bird Tower';
  }
}
