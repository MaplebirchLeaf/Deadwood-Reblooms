import Debug from '../../DeadwoodReblooms/Debug';
import type Vampire from '../Vampire';

export default function preview(vampire: Vampire, scene: string): string {
  const day = Time.days;
  const visitors: Record<string, string> = { vampireWitness: 'Robin', vampireRobin: 'Robin', vampireRefusal: 'Robin', vampireBitten: 'Robin', vampireSydney: 'Sydney', vampireKylar: 'Kylar' };
  const name = visitors[scene];
  const noon = ['vampireChapel', 'vampireBlessing', 'vampireSun', 'vampireHunter', 'vampireTreatment', 'vampireUndead'].includes(scene);
  const moon = ['vampireTurning', 'vampireChallenge', 'vampireCaptive', 'vampireLord'].includes(scene);
  const evening = scene === 'vampireStock' || scene === 'vampireWitness';
  const hour = evening ? 19 : name === 'Sydney' ? 21 : name ? 18 : noon ? 12 : 23;
  const month = scene === 'vampireWitness' ? 12 : Time.month;
  Debug.date(new DateTime(Time.year, month, moon ? Time.date.lastDayOfMonth : 12, hour, scene === 'vampireTurning' ? 58 : 0));
  V.saveDetails.exported.days += Time.days - day;
  Object.assign(V, { moor: 30, moormove: 'normal', possessed: 0, combat: 0, pain: 0, outside: 1, location: 'moor', money: 10000, control: V.controlmax, willpower: V.willpowermax });
  delete V.moor_hunt;
  const tf = maplebirch.char.transformation;
  V.MoreTransformations.vampire.cellar = true;
  V.foodstuff.garlic_bulb.amount = 6;
  V.worn.face = clone(setup.clothes.face[0]);
  V.mouthuse = 0;
  V.eventforced = 0;
  if (scene === 'vampireCrimsonFeast') {
    tf.setTransform('vampire', 4);
    Object.assign(V, { specialTransform: 1, demon: 6, demonbuild: 30, angel: 0, fallenangel: 0 });
    V.transformationParts.demon.wings = V.transformationParts.vampire.wings = 'hidden';
    vampire.blood = 500;
    return 'Deadwood Reblooms Vampire Crimson Feast';
  }
  if (scene === 'vampireBank' || scene === 'vampireStock') {
    tf.setTransform('vampire', 2);
    vampire.blood = 250;
    Object.assign(V, { phase: 1, exposed: 0, outside: 0 });
    Object.assign(V.MoreTransformations.vampire.bottles, { farm: -1, hospital: -1 });
    V.foodstuff.bottled_blood.amount = 0;
    if (scene === 'vampireBank') return 'Hospital Foyer';
    V.location = 'alex_farm';
    V.alexFarm.stage = 8;
    Object.assign(V.alexFarm.assault, { fight: false, happenedWhilePcAway: false, daysUntilNext: 2 });
    maplebirch.SugarCube.Wikifier.wikifyEval('<<farm_work_update>>');
    Object.assign(V.alexFarm.workday, { pigsFed: 6, pigsOut: 2, pigsPanicking: false, alexTask: 'admin' });
    Object.assign(V.alexFarm.workday.pig, { monster: false, monsterRoll: false });
    return 'Farm Work';
  }
  if (scene === 'vampireChapel') {
    Object.assign(V, { phase: 1, temple_rank: 'monk', grace: 10, exposed: 0, outside: 0 });
    return 'Temple Pray';
  }
  if (['vampireBlessing', 'vampireFord', 'vampireSpear', 'vampireFists', 'vampireBlades', 'vampirePartner'].includes(scene)) {
    const partner = scene === 'vampirePartner';
    V.MoreTransformations.vampire.watch = partner ? 'partner' : 'invited';
    Object.assign(V, { physique: 8500, sadism: 0, arousal: 0, skulduggery: 500 });
    for (const [slot, item] of Object.entries<{ type: string[] }>(V.worn)) {
      if (slot === 'handheld' || slot === 'handheld_left' || item.type.includes('holy')) V.worn[slot] = clone(setup.clothes[slot][0]);
    }
    const run = maplebirch.SugarCube.Wikifier.wikifyEval;
    if (scene === 'vampireBlessing') {
      V.MoreTransformations.vampire.holy_water = true;
      Object.assign(V, { outside: 0, phase: 1, exposed: 0, grace: 10, spear_vessel: 'sea', temple_spear_mission: 2 });
      if (Time.weekDay === 1) Time.setTime(14, 0);
      run('<<initnpc "Jordan">><<upperwear "school shirt">><<lowerwear "school trousers">><<generalWear "handheld" "cane">>');
      if (maplebirch.get('StreetLife') && maplebirch.get('Equipment')) run('<<generalWear "handheld_left" "small knife">>');
      return 'Temple Jordan';
    }
    if (scene === 'vampireSpear') {
      V.spear_vessel = 'held';
      V.Temple.virgo = '';
      run('<<generalWear "handheld" "spear of Virgo">>');
    } else if (scene !== 'vampireFists') {
      run('<<neckwear "holy pendant">>');
      run(scene === 'vampireBlades' ? '<<generalWear "handheld" "small knife">><<generalWear "handheld_left" "machete">>' : '<<generalWear "handheld" "cane">>');
      V.worn.handheld.deadwood_reblooms_blessed = true;
      if (scene === 'vampireBlades') V.worn.handheld_left.deadwood_reblooms_blessed = true;
    }
    return partner ? 'Deadwood Reblooms Vampire Approach' : 'Deadwood Reblooms Vampire Farmhouse';
  }
  if (scene === 'vampireWatch') {
    V.MoreTransformations.vampire.holy_water = true;
    V.physique = 11000;
    return 'Deadwood Reblooms Vampire Farmhouse';
  }
  if (name) {
    tf.setTransform('vampire', scene === 'vampireWitness' ? 5 : 2);
    if (scene === 'vampireWitness') V.physique = 11000;
    vampire.blood = scene === 'vampireRobin' ? 180 : 250;
    const refuse = scene === 'vampireRefusal';
    Debug.partners(refuse ? 'None' : name);
    const memory = maplebirch.npc.memory(name);
    memory.delete('deadwood-reblooms:blood');
    memory.delete('deadwood-reblooms:witness');
    memory.delete('deadwood-reblooms:witness-talk');
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<endevent>><<initnpc "${name}">>`);
    Object.assign(C.npc[name], { init: 1, state: 'active', love: refuse ? 45 : name === 'Kylar' ? 80 : 100, trauma: 0, lust: 0 });
    V.outside = 0;
    V.phase = 1;
    if (name === 'Sydney') {
      V.sydneyromance = 1;
      Object.assign(C.npc.Sydney, { purity: 0, corruption: 30 });
      V.sydney.rank = 'monk';
      V.sydneySeen.pushUnique('initiate');
      V.daily.sydney.punish = false;
      return 'Temple Sydney';
    }
    if (name === 'Kylar') {
      V.kylar.romance = true;
      V.location = 'kylarmanor';
      return 'Manor Kylar';
    }
    V.robin.romance = !refuse;
    V.robin.hurt.daysLeft = 0;
    V.robin.punishment.current = 'none';
    V.robin.locationOverride = { location: 'orphanage', during: [18, 19, 20] };
    if (scene === 'vampireBitten') vampire.donors.bitten(name);
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Robin>><<person1>>');
    return 'Robin Options';
  }
  if (scene === 'vampireHunt') {
    tf.setTransform('vampire', 1);
    vampire.blood = 500;
    V.outside = 0;
    return 'Deadwood Reblooms Vampire Cellar';
  }
  if (scene === 'vampireHunter') return 'Deadwood Reblooms Vampire Patrol';
  if (scene === 'vampireRescue') {
    vampire.bite();
    V.physique = 11000;
    return 'Deadwood Reblooms Vampire Clash';
  }
  if (scene === 'vampireBite') {
    V.athletics = 400;
    return 'Deadwood Reblooms Vampire Approach';
  }
  if (['vampireChallenge', 'vampirePursuit', 'vampireQuarry', 'vampireGuard'].includes(scene)) Object.assign(V, { physique: 12000, willpower: 800, arousal: 0 });
  if (scene === 'vampireTreatment' || scene === 'vampireTurning') {
    vampire.bite();
    if (scene === 'vampireTurning') V.MoreTransformations.vampire.infection!.until = Time.date.timeStamp + 120;
    V.foodstuff.bread.amount = V.foodstuff.red_wine.amount = 10;
    return scene === 'vampireTurning' ? 'Moor' : 'Deadwood Reblooms Vampire Farmhouse';
  }
  const encounters: Record<string, string> = { vampirePatrol: 'Patrol', vampireKin: 'Approach', vampireClash: 'Clash' };
  if (encounters[scene]) {
    tf.setTransform('vampire', 3);
    vampire.blood = 450;
    Object.assign(V, { physique: 11000, arousal: 0, skulduggery: 350, willpower: 700 });
    return 'Deadwood Reblooms Vampire ' + encounters[scene];
  }
  const levels: Record<string, number> = { vampireCastle: 1, vampireSun: 2, vampireUndead: 3, vampireRitual: 3, vampireScent: 4, vampireHearts: 4, vampireLord: 6, vampireGuard: 6, vampirePursuit: 6 };
  tf.setTransform('vampire', levels[scene] ?? 5);
  if (scene === 'vampireRitual' || scene === 'vampireScent') {
    vampire.blood = 0;
    vampire.feed(1000);
    if (scene === 'vampireScent') {
      vampire.moor.resolve('stake');
      V.foodstuff.hunter_heart.amount = V.foodstuff.bottled_blood.amount = 1;
    }
  }
  vampire.blood = 850;
  if (scene === 'vampirePursuit' || scene === 'vampireGuard') {
    V.MoreTransformations.vampire.thrall = true;
    vampire.moor.trace();
    return scene === 'vampirePursuit' ? 'Moor' : 'Deadwood Reblooms Vampire Quarry';
  }
  if (scene === 'vampireHearts') {
    V.MoreTransformations.vampire.cutting = null;
    V.physique = 11000;
    vampire.blood = 850;
    vampire.feed(150);
    return 'Deadwood Reblooms Vampire Quarry';
  }
  if (scene === 'vampireQuarry') return 'Deadwood Reblooms Vampire Quarry';
  if (scene === 'vampireSun') return 'Moor';
  if (scene === 'vampireUndead') {
    Object.assign(V.MoreTransformations.treasure, { found: true, bound: true, coins: 1 });
    tf.setTransform('undead', 1);
    Object.assign(V, { outside: 0, phase: 1, grace: 40, temple_rank: 'monk', exposed: 0 });
    if (Time.weekDay === 1) Time.setTime(14, 0);
    maplebirch.SugarCube.Wikifier.wikifyEval('<<initnpc "Jordan">>');
    return 'Temple Jordan';
  }
  V.moor = 100;
  if (scene === 'vampireCastle') return 'Castle';
  if (scene === 'vampireCaptive') {
    V.skulduggery = 500;
    maplebirch.SugarCube.Wikifier.wikifyEval("<<badEndTracking 'Dracula'>>");
    return 'Deadwood Reblooms Vampire Thrall';
  }
  return 'Deadwood Reblooms Vampire Cellar';
}
