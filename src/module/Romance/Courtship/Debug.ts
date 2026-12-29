import Debug from '../../DeadwoodReblooms/Debug';

function mason(scene: string): void {
  Memories.Mason.add('toldPcAboutPond');
  Memories.Mason.add('firstPondVisit');
  V.daily.mason.metPcAtLake = true;
  if (scene === 'masonPond') delete V.mason_pond;
  else V.mason_pond = 1;
  V.weatherObj.ice.lake = 0;
  V.swimmingskill = 400;
  if (scene === 'masonShelter') Weather.set('lightPrecipitation', true, 120);
  if (scene === 'masonIce' || scene === 'masonDive') {
    Memories.Mason.add('rescuedPcUnderIce');
    if (scene === 'masonDive') Memories.Mason.add('letPcDiveUnderIce');
    else Memories.Mason.delete('letPcDiveUnderIce');
    V.weatherObj.ice.lake = 100;
    V.weatherObj.snow = 100;
    V.foresthunt = 0;
    V.location = 'lake';
    V.outside = 1;
  }
  if (scene === 'masonRace') {
    maplebirch.SugarCube.Wikifier.wikifyEval('<<upperstrip>><<lowerstrip>><<underupperwear "school swimsuit">><<exposure>>');
    V.swimmingskill = 980;
  }
  if (scene === 'masonTalk' || scene === 'masonClear') {
    maplebirch.npc.memory('Mason').record('deadwood-reblooms:pool', scene === 'masonTalk' ? 'tell' : 'laugh');
  }
  if (scene === 'masonPool' || scene === 'masonClear') {
    Object.assign(V, { schoolstate: 'fifth', poolroomstate: 'own', swimall: 0, swimnudecounter: 0, phase: 0, location: 'pool' });
    maplebirch.SugarCube.Wikifier.wikifyEval('<<upperstrip>><<lowerstrip>><<underupperwear "school swimsuit">><<exposure>>');
  }
}

function charlie(scene: string): void {
  Memories.Charlie.add('firstLesson');
  V.money = Math.max(V.money, 2400);
  Object.assign(V.danceStudio, { stage: 2, jobOffered: false, anger: scene === 'charlieClass' ? 2 : 0 });
  V.danceskill = scene === 'charlieSolo' ? 900 : 200;
  C.npc.Charlie.rapport = ['charlieSolo', 'charlieLesson'].includes(scene) ? 0 : scene === 'charlieDate' ? 20 : 40;
  if (scene === 'charlieEncore') {
    C.npc.Charlie.rapport = 50;
    Memories.Charlie.add('pcToldAboutBailey');
    V.danceStudio.jobOffered = true;
    maplebirch.npc.memory('Charlie').record('deadwood-reblooms:duet', 'hand', Time.date.midnight.addDays(-1).timeStamp);
  }
  V.phase = scene === 'charlieDistance' ? 2 : 0;
  if (scene === 'charlieDistance') maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Charlie>><<person1>>');
}

export default function courtship(scene: string): string {
  const wren = scene.startsWith('wren');
  const fare = scene === 'remyFare' || scene === 'remyFareLimit';
  const caught = scene === 'remyNight3' || scene === 'remyNightLimit';
  const name = wren ? 'Wren' : scene.startsWith('remy') ? 'Remy' : scene.startsWith('mason') ? 'Mason' : 'Charlie';
  const [, , target, time] = maplebirch.get('Romance')!.scenes[scene];
  const winter = scene === 'masonIce' || scene === 'masonDive';
  const date = new DateTime(Time.year, winter ? 1 : 9, 12, Math.floor(time / 100), time % 100);
  const weekday = scene === 'remyGift' ? 5 : wren ? 7 : name === 'Charlie' ? 6 : target === '*Swimming Lesson' ? 2 : 1;
  Debug.date(date.addDays((weekday - date.weekDay + 7) % 7));
  V.bailey.rent.daysUntilDue ??= 7;
  Object.assign(V, {
    combat: 0,
    eventforced: 0,
    possessed: 0,
    stress: 0,
    tiredness: 0,
    pain: 0,
    exposed: 0,
    eventskip: 1,
    water: 0,
    underwater: 0,
    leftarm: 0,
    rightarm: 0,
    location: wren ? 'underground' : name === 'Mason' ? 'lake' : name === 'Charlie' ? 'dance_studio' : 'riding_school'
  });
  delete V.nextPassage;
  delete V.nextPassageCheck;
  maplebirch.SugarCube.Wikifier.wikifyEval("<<endevent>><<unbindtemp>><<dry_full>><<exposure>><<initnpc '" + name + "'>>");
  Object.assign(C.npc[name], { init: 1, state: 'active', love: 45 });
  const memory = maplebirch.npc.memory(name);
  for (const key of ['company', 'date', 'friends', 'dating', 'carriage', 'returned', 'ended', 'office', 'hand', 'confided', 'yard', 'gem', 'remyGift', 'duet', 'distance', 'pool'])
    memory.delete('deadwood-reblooms:' + key);
  if (scene.endsWith('Ask') || scene === 'charlieDuet') memory.add('deadwood-reblooms:friends');
  const partners = ['masonDusk', 'masonShelter', 'charlieEncore', 'wrenPartner', 'wrenFarm', 'remyPaddock', 'remyCell', 'remyEscape', 'remyPublic', 'remyGift', 'remyNightLimit'].includes(scene);
  if (partners) memory.add('deadwood-reblooms:dating');
  if (wren || name === 'Remy') {
    maplebirch.npc.memory('Wren').delete('deadwood-reblooms:live-cargo');
    maplebirch.npc.memory('Remy').delete('deadwood-reblooms:carriage');
  }
  if (wren || fare) {
    if (!wren) {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<initnpc Wren>>');
      Object.assign(C.npc.Wren, { init: 1, state: 'active', love: 40 });
    }
    Memories.Wren.add('metPcAtSmugglerPub');
    Memories.Wren.add('toldPcName');
    delete V.wren.heist.tonight;
    if (maplebirch.get('StreetLife')) V.StreetLife.stage = 'done';
    C.npc.Wren.trust = scene === 'wrenCards' ? 0 : wren ? 35 : 30;
  }
  if (name === 'Mason') mason(scene);
  else if (name === 'Charlie') charlie(scene);
  else if (wren) {
    if (partners) {
      C.npc.Wren.trust = 45;
      memory.add('deadwood-reblooms:live-cargo');
      memory.record('deadwood-reblooms:hand', 'wait', Time.date.midnight.addDays(-1).timeStamp);
      if (scene === 'wrenFarm') Memories.Remy.add('keptPcAtUndergroundFarm');
      else Memories.Remy.delete('keptPcAtUndergroundFarm');
    }
    if (scene === 'wrenGem') memory.add('deadwood-reblooms:gem');
    if (scene === 'wrenReply') maplebirch.npc.memory('Remy').record('deadwood-reblooms:carriage', 'name');
  } else {
    const captive = scene === 'remyCell' || scene === 'remyGift';
    const escaped = scene === 'remyReturn' || scene === 'remyEscape';
    V.remy.lastMetAt = escaped || captive ? 'undergroundFarm' : 'ridingSchool';
    V.avery_fate = '';
    Memories.Remy.add('metAtRidingSchool');
    if (escaped || captive || scene === 'remyPublic') Memories.Remy.add('keptPcAtUndergroundFarm');
    else Memories.Remy.delete('keptPcAtUndergroundFarm');
    C.npc.Remy.suspicion = scene === 'remyGuarded' ? 50 : scene === 'remyStable' ? 10 : 0;
    if (fare) {
      if (scene === 'remyFareLimit') C.npc.Remy.suspicion = 80;
      maplebirch.npc.memory('Wren').delete('deadwood-reblooms:carriage');
      maplebirch.npc.memory('Wren').add('deadwood-reblooms:live-cargo');
    } else if (scene.startsWith('remyNight')) {
      V.weekly.theft.ridingSchool = false;
      if (scene === 'remyNightLimit') C.npc.Remy.suspicion = 50;
      C.npc.Remy.love = caught ? 70 : scene === 'remyNight2' ? 50 : 30;
    } else if (captive) {
      Object.assign(V, { location: 'farm', bus: 'livestock', stress: 720, phase: 1 });
      V.livestock.obey = 65;
      if (scene === 'remyCell') maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Remy>><<person1>><<loveInterestAdd "Remy">>');
    } else if (scene === 'remyEscape' || scene === 'remyPublic') {
      const today = new DateTime(Time.date);
      const ago = (days: number) => Time.setDate(new DateTime(today).addDays(-days));
      ago(9);
      memory.record('deadwood-reblooms:returned', 'escort');
      maplebirch.SugarCube.Wikifier.wikifyEval('<<badEndTracking "Underground Farm" {reason:"uFarmRidingSchool"}>>');
      ago(7);
      maplebirch.SugarCube.Wikifier.wikifyEval('<<badEndTrackingEnd "Underground Farm" {reason:"uFarmEscapedNightHole"}>>');
      if (scene === 'remyPublic') {
        ago(6);
        memory.record('deadwood-reblooms:returned', 'public');
        ago(1);
        memory.record('deadwood-reblooms:yard', 'lead', Time.date.midnight.timeStamp);
      }
      Time.setDate(today);
      C.npc.Remy.suspicion = scene === 'remyPublic' ? 25 : 100;
    }
  }
  const nights = scene === 'remyFareLimit' ? 3 : fare || caught ? 2 : scene === 'remyNight2' ? 1 : 0;
  for (let night = nights; night > 0; night--) memory.record('deadwood-reblooms:office', undefined, Time.date.midnight.addDays(-night).timeStamp);
  const dates = scene === 'remyAsk' || (name === 'Remy' && partners) ? 2 : partners || ['remyDrive', 'remyStable', 'wrenAsk', 'masonAsk', 'charlieAsk'].includes(scene) ? 1 : 0;
  if (!['wrenCards', 'remyReturn', 'masonPond', 'charlieLesson'].includes(scene)) {
    for (let day = 3 + dates; day > 0; day--) memory.record('deadwood-reblooms:company', 'visit', Time.date.midnight.addDays(-day).timeStamp);
    for (let day = dates; day > 0; day--)
      memory.record('deadwood-reblooms:date', scene === 'masonDusk' ? 'win' : ['masonAsk', 'masonShelter'].includes(scene) ? 'watch' : undefined, Time.date.midnight.addDays(-day).timeStamp);
  }
  return target.slice(1);
}
