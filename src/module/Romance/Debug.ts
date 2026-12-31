import courtship from './Courtship/Debug';
import Debug from '../DeadwoodReblooms/Debug';

function clock(scene: string, time: number) {
  const hour = Math.floor(time / 100),
    minute = time % 100;
  const year = Time.year;
  const summer = year + (Time.month > 7 ? 1 : 0);
  let date = new DateTime(Time.date);
  if (scene === 'halloween' || scene === 'secret') date = new DateTime(year, 10, 31);
  else if (scene === 'morning') date = new DateTime(year, 11, 1);
  else if (scene === 'christmas') date = new DateTime(year, 12, 25);
  else if (['garden', 'clean'].includes(scene)) {
    date = new DateTime(summer, 7, 22);
    date = date.addDays((10 - date.weekDay) % 7);
  } else {
    const school = [
      'lesson',
      'transfer',
      'canteen',
      'hint',
      'transferLibrary',
      'science',
      'corrupt',
      'study',
      'chat',
      'tease',
      'anatomy',
      'partner',
      'note',
      'protect',
      'late',
      'sirris',
      'kylarPlay',
      'kylarSchool',
      'kylarWords',
      'kylarScold',
      'kylarReturn',
      'kylarRescue',
      'kylarConfession',
      'kylarTogether',
      'kylarBox',
      'whitneySchool',
      'whitneyAftercare',
      'whitneyTurf',
      'whitneyBikes',
      'whitneySide',
      'lambSydney',
      'lambSydneyAfter'
    ].includes(scene);
    const weekday = scene.startsWith('whitney') && !school ? 2 : school ? 3 : ['mass', 'vigil', 'strial'].includes(scene) ? 1 : scene === 'after' ? 2 : 7;
    if (school && !Time.isSchoolDay(date)) date = new DateTime(year, 9, 12);
    if ((scene.startsWith('whitney') && !school) || ['survey', 'fish', 'grill', 'meteor', 'swim', 'balloon'].includes(scene)) date = new DateTime(summer, 7, 22);
    date = date.addDays((weekday + 7 - date.weekDay) % 7);
  }
  Debug.date(date.midnight.addHours(hour).addMinutes(minute));
  if (scene.startsWith('whitney') || scene.startsWith('kylar') || ['meteor', 'swim', 'fish', 'grill', 'lemonade', 'survey', 'secret'].includes(scene)) Weather.set('clear', true, 360);
  if (scene === 'whitneyPark') Weather.set('lightPrecipitation', true, 120);
  if (scene === 'rain') Weather.set('heavyPrecipitation', true, 90);
  if (scene === 'meteor') {
    const { timeStamp } = Time.date;
    V.options.maplebirch.CelestialAnomalies.MeteorShower = true;
    V.CelestialAnomalies.stored.meteor_shower = [{ start: timeStamp - 300, end: timeStamp + 7200 }];
  }
}

function temple(scene: string) {
  const t = V.Romance.robin.temple;
  const robin = maplebirch.get('Romance')!.robin.temple;
  const day = robin.trial.today;
  Object.assign(t, { stage: 'member', grace: 80, service: 15, vigil_result: 'passed' });
  if (scene === 'rehearsal') t.choir = true;
  if (scene === 'invite') t.stage = 'none';
  if (scene === 'jordan') t.stage = 'invited';
  if (['trial', 'retry', 'prepare'].includes(scene)) {
    t.stage = 'scheduled';
    t.exam_day = day + (scene === 'prepare' ? 1 : 0);
    if (scene !== 'prepare') {
      t.assessment_day = -1;
      Object.assign(C.npc.Robin.virginity, { penile: scene === 'trial', vaginal: scene === 'trial' });
    }
  }
  const event = ['bowls', 'linen', 'shelter', 'visitor'].indexOf(scene);
  if (scene === 'bowls' || scene === 'donate') V.soup_kitchen_known = 1;
  if (event >= 0) Object.assign(t, { prayer_event_day: Time.days, prayer_event: event + 1, prayer_event_resolved: false });
  if (scene === 'hospital') t.rest_day = Time.days;
  if (scene.startsWith('confess')) {
    V.confessionsTaken = 5;
    V.weekly.ivoryWraith.cameToPcConfessionBooth = true;
    t.intimacy_count = 3;
    V.robin.rent.pcPaysForRobin = scene === 'confessRent';
    if (scene === 'confessVow') Object.assign(t, { stage: 'promised', temple_promised: 'Robin' });
    V.eventPoolOverride = 'confession_robin_' + (scene === 'confessRent' ? 'things' : scene === 'confessVow' ? 'promised_2' : 'romance');
  }
  if (scene === 'faith') {
    t.faith_band = 'doubt';
    t.faith_transition = 'doubt';
    C.npc.Robin.conviction = 10;
    C.npc.Robin.doubt = 80;
  }
  if (scene === 'garden' || scene === 'clean') {
    t.work_day = Time.days;
    V.phase = 'deadwood-reblooms-robin-temple-' + (scene === 'garden' ? 'garden' : 'cleaning');
  }
  if (scene === 'gifts') V.foodstuff.sticky_toffee_pudding = { ...V.foodstuff.sticky_toffee_pudding, amount: 2 };
  if (scene === 'spear') V.temple_spear_mission = 1;
  if (scene === 'vigil') {
    t.vigil_result = '';
    V.temple_rank = 'initiate';
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Jordan>><<person1>>');
  }
  if (scene === 'after') t.vigil_followup = true;
  if (scene === 'promise') {
    t.stage = 'approved';
    t.evaluation_day = day;
  }
  if (scene === 'clasp') {
    Object.assign(C.npc.Robin.chastity, { anus: 'anal shield', vagina: 'chastity belt', penis: 'chastity belt' });
    t.clasp_equipped = true;
  }
  if (scene === 'folio') V.temple_calligraphy = 20;
  if (['monthly', 'joint', 'penance', 'survey', 'secret', 'dream'].includes(scene)) {
    Object.assign(t, { stage: 'promised', temple_promised: 'Robin', monthly_checked: false, chastity_timer: 0 });
    if (['joint', 'penance', 'dream'].includes(scene)) {
      t.dual_promise = true;
      V.templePromised = 'Sydney';
      t.secret.first = 'Robin';
      t.secret.stage = 'complete';
      if (scene === 'penance') robin.penance.start(true);
    }
    if (['survey', 'secret'].includes(scene)) {
      Object.assign(t.secret, {
        stage: scene === 'secret' ? 'travelling' : 'research',
        folio: true,
        first: 'Robin',
        robin_day: Time.days,
        sydney_day: Time.days,
        survey_day: scene === 'secret' ? Time.days : -1,
        night: Time.days
      });
      V.promiscuity = 100;
      V.ivoryWraith.hunt.progress = 0;
      V.foresthunt = 0;
      V.laketeenspresent = 0;
      for (const name of ['Sydney', 'Robin']) Object.assign(C.npc[name].chastity, { penis: '', anus: '', vagina: '' });
    }
  }
}

function partners(...names: string[]) {
  Debug.partners(...names);
  if (names.length > 1) {
    V.awareness = Math.max(V.awareness, 300);
    V.awarelevel = Math.max(V.awarelevel, 2);
  }
  V.robin.romance = names.includes('Robin');
  V.sydneyromance = names.includes('Sydney') ? 1 : 0;
}

function sydney(scene: string, target: string) {
  const s = V.Romance.sydney;
  s.daily = { day: Time.days };
  const lunch = ['transfer', 'transferLibrary', 'canteen'].includes(scene);
  V.sydneyScience = lunch || scene === 'hint' ? 0 : 1;
  V.schoolstate = lunch ? 'lunch' : 'first';
  V.daily.school.attended.science = false;
  V.schoolevent = 0;
  V.schooleventtimer = 1;
  V.phase = 0;
  if (target === 'Sydney Science Event' || ['study', 'chat', 'tease', 'anatomy'].includes(scene)) V.sydneySeen.pushUnique('science');
  if (target === 'Sydney Science Event') V.eventPoolOverride = scene === 'partner' ? 'scienceGroup' : scene === 'note' ? 'scienceSydneyTease' : 'scienceDelinquents';
  if (scene === 'reschedule') {
    V.adultshopopeningsydney = false;
    Object.assign(s.estate, { access: 'invited', visit_day: Time.days, visit_change: { from: Time.days, to: Time.days + 1 } });
  }
  if (scene === 'sgarden') {
    V.phase = 'sydney-garden-work';
    s.daily.garden = true;
  }
  if (scene === 'quarters') {
    V.phase = 'sydney-quarters-work';
    s.daily.quarters = true;
  }
  if (scene === 'strial') {
    s.daily.trial_talk = true;
    V.phase = 'sydney-trial-talk';
    V.sydney.rank = 'initiate';
  }
  if (scene === 'sirris') {
    V.adultshopclerk = 1;
    C.npc.Sirris.love = 70;
  }
  if (scene.startsWith('sidepath')) {
    V.sydneySeen.pushUnique('Kylar manor');
    s.daily.met = true;
    if (scene === 'sidepathDream') Object.assign(V.Romance.kylar.lost_lamb, { endings: ['stay', 'verdict', 'main'], sydney_talk: true });
  }
  if (scene === 'kitchen') maplebirch.SugarCube.Wikifier.wikifyEval("<<saveFavoriteFood 'Sydney' 'apple_crumble'>>");
  if (scene === 'family' || scene === 'dinner' || scene === 'talk') V.phase = scene === 'talk' ? 'sirris-chat' : 'sirris-' + scene;
  if (scene === 'estudy') {
    V.science = 600;
    maplebirch.npc.memory('Sirris').delete('deadwood-reblooms:diagram');
  }
  if (scene === 'tension' || scene === 'room') V.promiscuity = 60;
  if (scene === 'project') V.LifeSimulation.school.role = 'president';
  if (scene === 'tease') V.phase = 1;
  if (scene === 'anatomy') {
    V.scienceprogression = 0;
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Sirris>><<person1>>');
  }
  if (lunch) {
    V.phase2 = 0;
    V.daily.school.lunchEaten = 0;
    if (scene === 'canteen') {
      V.sydneySeen.pushUnique('deadwood-reblooms:canteen');
      V.promiscuity = 60;
      delete V.daily.sydney.crawl;
    }
    V.sydneySeen.pushUnique('library', 'deadwood-reblooms:science');
  }

  V.sydneyLate = scene === 'late' ? 1 : 0;
  if (scene === 'halloween' || scene === 'morning') {
    s.halloween = { year: Time.year, stage: scene === 'morning' ? 'rest' : 'kylar' };
  }
  if (target.startsWith('Sirris') && !['invitation', 'sirris'].includes(scene)) Object.assign(s.estate, { access: scene === 'gate' ? 'invited' : 'visited', visit_day: Time.days });
  s.dorm = scene === 'sinvite' ? '' : 'invited';
  sydneySchedule();
}

function asylum(scene: string, target: string, time: number): string {
  const mode = scene === 'escape' ? 'RobinEscape' : scene === 'asylumCaught' ? 'RobinCaught' : 'RobinAsylum';
  Debug.isolate(
    mode,
    /^(?:Deadwood Reblooms (?:Robin (?:Asylum|Tentacle) |Property Home|Finance Blackjack(?: Rules)?$)|Robin's Room Entrance|Robin Options|Asylum|Hospital Foyer|Passout Tentacle World|Tentacle Plains$)/,
    undefined,
    ['Robin', 'Harper']
  );
  Debug.date(new DateTime(Time.year, Time.month, Time.monthDay, Math.floor(time / 100)));
  const { Wikifier } = maplebirch.SugarCube;
  Wikifier.wikifyEval('<<endevent>><<initnpc Robin>><<unbind>>');
  partners('Robin');
  const finance = maplebirch.get('Finance');
  const romance = maplebirch.get('Romance')!;
  V.Romance.robin = clone(romance.defaults.state.robin);
  const r = V.Romance.robin;
  const ward = r.asylum;
  Object.assign(V, { stress: 0, pain: 0, tiredness: 0, exposed: 0, asylumbound: 0, suspicion: 20, asylumstatus: 40, asylumkeycard: 1, location: 'home' });
  Object.assign(C.npc.Robin, { state: 'active', love: 90, dom: 55, trauma: 95 });
  V.robin.hurt.daysLeft = 0;
  V.robin.punishment.current = 'none';
  V.robin.traumaHealMultiplier = 1;
  V.robin.rent.missedPayments = 0;
  V.robin.reunion.whichToPlay = undefined;
  delete V.robin.locationOverride;
  if (finance) V.Finance.orphanage.pc_bought_out = scene === 'asylumChallenge';
  const step = ['asylumLight', 'asylumGame', 'asylumDoor'].indexOf(scene);
  if (step >= 0 || scene === 'asylumHome') {
    ward.recovery_step = Math.max(0, step);
    ward.status = 'recovering';
    ward.recovery_day = Time.days;
    C.npc.Robin.trauma = 85 - 8 * ward.recovery_step;
    r.shop = scene === 'asylumDoor';
    if (scene === 'asylumHome') {
      V.Finance.real_estate.owned.high = true;
      delete V.Finance.real_estate.management.high;
      V.Finance.real_estate.residents = { high: ['Robin'] };
      finance!.realEstate.visit('high');
    } else V.robin.locationOverride = { location: 'orphanage', during: [19, 20] };
  } else {
    V.robin.rent.missedPayments = -1;
    Object.assign(ward, { status: 'admitted', admitted_day: Time.days - 7, checked_day: Time.days, saved_debt: 1 });
    maplebirch.npc.memory('Robin').delete('deadwood-reblooms:taken');
    if (target === '*Hospital Foyer') {
      r.bailey_defeated = scene === 'asylumChallenge';
      if (finance) {
        V.Finance.bank.payment_method = 'cash';
        V.Finance.donations.total.hospital = scene === 'asylumDonor' ? finance.donations.projects.find(project => project.id === 'hospital')!.goal : 0;
      }
      V.money = romance.robin.asylum.transfer.price;
    } else if (scene === 'trail') {
      V.Breakthroughs.traits.deviancy = true;
      V.location = 'tentworld';
      V.tentacleEntrance = 'mirror';
      Wikifier.wikifyEval('<<tentacleworldintro>>');
    } else if (scene !== 'trauma') {
      Wikifier.wikifyEval('<<upperwear "patient gown">>');
      V.location = 'asylum';
      ward.met = scene !== 'meeting';
      ward.steadied = scene === 'asylumPlan' || scene === 'asylumTactic' || target === 'Robin Asylum Escape';
      ward.harper_warned = scene === 'asylumTactic' || target === 'Robin Asylum Escape';
      if (ward.steadied) C.npc.Robin.trauma = 90;
      if (scene === 'asylumTactic') ward.plan = 1;
      if (target === 'Robin Asylum Escape') {
        ward.plan = 2;
        ward.tactic = scene === 'escape' ? 'shifts' : 'door';
      }
    }
  }
  return target.startsWith('*') ? target.slice(1) : 'Deadwood Reblooms ' + target;
}

function robin(scene: string, target: string) {
  const r = V.Romance.robin;
  Object.assign(r, { lemonade: 2, chocolate: 2, reserve: 25000 });
  if (scene === 'gift') {
    maplebirch.npc.memory('Robin').delete('deadwood-reblooms:admittedGift');
    Object.assign(r, { anonymous_gift: 50, anonymous_gift_day: Time.days - 1 });
    V.phase = 0;
  }
  if (scene === 'lesson' || scene === 'tutor') maplebirch.npc.memory('Robin').add('deadwood-reblooms:tutor');
  r.tutor = scene === 'lesson';
  r.tutor_day = Time.days - 1;
  let location = 'orphanage';
  if (['fish', 'grill', 'swim', 'balloon'].includes(scene)) location = 'beach';
  if (scene === 'lesson') location = 'tutor';
  if (scene === 'night') location = 'sleep';
  const rebellion = ['self', 'both', 'rebel', 'hall', 'allies', 'uprising', 'hope', 'defiance'].includes(scene);
  if (target.startsWith('Robin Shop') || scene === 'accounts' || scene === 'drinks' || rebellion) {
    const stages = { proposal: 'none', application: 'planning', site: 'applied', inspection: 'site', permit: 'inspected', opening: 'permitted' } as const;
    r.shop_stage = stages[scene as keyof typeof stages] ?? 'none';
    r.shop = !(scene in stages);
    r.shop_application_day = r.shop_inspection_day = Time.days - 2;
    if (['application', 'permit'].includes(scene)) location = 'townhall';
    else if (['shop', 'shift', 'stock', 'staff', 'accounts', 'drinks', 'site', 'inspection', 'opening'].includes(scene)) location = 'shop';
    if (r.shop) {
      r.shop_stock = 3;
      Object.assign(r.investment, { agreed: true, treasury: 500000 });
    }
    if (scene === 'drinks') {
      V.LifeSimulation.school.role = 'president';
      Object.assign(V.Finance.bank, { opened: true, debit_card: true, balance: 500000 });
    }
    if (scene === 'proposal') r.shop_stage = 'planning';
  }
  if (maplebirch.get('Finance') && (scene === 'pay' || scene === 'buyout' || rebellion)) {
    V.Finance.bank.bailey_knows_account = false;
    Object.assign(V.Finance.orphanage, { offer: null, agreed: scene === 'buyout', pc_bought_out: false, robin_bought_out: false });
  }
  if (scene === 'pay' || scene === 'buyout') {
    const buyout = scene === 'buyout';
    V.bus = 'home';
    V.money = buyout ? 60000000 : 0;
    V.childRecords = [];
    delete V.babyIntros?.Bailey;
    Object.assign(V.bailey.rent, { amount: 50000, daysUntilDue: buyout ? 3 : 0, timesRaised: 3, paymentsInARow: 2, confiscation: null });
    V.bailey.fights.pcWinsSinceLastPaid = 0;
    delete V.robin.rent.collectedInRobinsRoom;
    if (V.LifeSimulation) V.LifeSimulation.bailey_rent_debt = 0;
    Memories.Robin.add('pcKnowsRobinPaysBailey');
    r.self_rent = r.both_rent = !buyout;
  }
  if (rebellion) {
    Memories.Robin.add('pcKnowsRobinPaysBailey');
    V.bailey.rent.amount = 50000;
    V.bailey.rent.confiscation = null;
    V.bailey.rent.timesRaised = 3;
    V.bailey.fights.pcWinsSinceLastPaid = 3;
    V.orphan_hope = scene === 'hope' ? 49 : 50;
    V.orphan_reb = scene === 'defiance' ? 49 : 50;
    r.self_rent = scene !== 'self';
    r.both_rent = r.self_rent && scene !== 'both';
    r.bailey_defeated = false;
    r.rebellion = r.both_rent && scene !== 'rebel';
    r.victories = scene === 'hall' ? 2 : scene === 'allies' ? 3 : 4;
    r.allies = r.rebellion && r.victories >= 3;
    r.solidarity = r.allies && r.victories === 4;
  }
  if (target === '*Temple Jordan' || target.startsWith('Robin Temple') || scene.startsWith('confess') || scene === 'vigil' || scene === 'folio') {
    temple(scene);
    if (scene !== 'invite') location = 'temple';
  }
  V.robin.locationOverride = { location, during: Array.from({ length: 24 }, (_, i) => i) };
  V.location = ['sleep', 'orphanage'].includes(location) ? 'home' : location === 'shop' ? 'deadwood_reblooms_robin_shop' : location;
}

function manor(scene: string, target: string) {
  Object.assign(C.npc.Kylar, { love: 80, lust: 60, rage: 10 });
  V.kylar.searchingForPc = V.kylar.stalking.inProgress = false;
  V.badEndStats = V.badEndStats.filter((entry: { source: string }) => entry.source !== 'Kylar Abduction');
  V.kylar.romance = !['kylarEscape', 'kylarReturn', 'kylarRescue', 'kylarConfession'].includes(scene);
  if (!V.kylar.romance) partners();
  V.location = 'kylar_manor';
  V.kylar.altar.storyStage = 3;
  Memories.Kylar.add('pcSleptAtManor');
  const memory = maplebirch.npc.memory('Kylar');
  for (const key of ['schoolWalk', 'followed', 'alley', 'parting', 'confession']) memory.delete('deadwood-reblooms:' + key);
  if (target === 'Kylar School' || scene === 'kylarEscape') {
    Memories.Kylar.delete('pcSleptAtManor');
    memory.delete('deadwood-reblooms:stay');
    V.kylar.stockholm = false;
  } else if (scene === 'kylarInvite' || scene === 'kylarStalk' || scene === 'kylarConfront') memory.delete('deadwood-reblooms:stay');
  else memory.add('deadwood-reblooms:stay');
  if (scene === 'kylarEscape') {
    V.location = 'kylar_manor';
    maplebirch.SugarCube.Wikifier.wikifyEval('<<badEndTracking "Kylar Abduction" { reason: "kylarAbduction" }>>');
  } else if (scene === 'kylarStalk' || scene === 'kylarConfront') {
    V.location = 'town';
    V.bus = 'domus';
    V.outside = 1;
    C.npc.Kylar.lust = 35;
    Object.assign(V.kylar.stalking, { inProgress: true, hoursLeft: 0 });
    if (scene === 'kylarStalk') {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Kylar>><<person1>>');
      V.NPCList[0].skills = { athletics: 750, security: 750 };
      V.molestationstart = 1;
    }
  } else if (scene.startsWith('lamb')) {
    V.sydneySeen.delete('Kylar manor');
    if (scene === 'lambEvidence' || scene === 'lambSydneyAfter') V.sydneySeen.pushUnique('Kylar manor');
    if (scene === 'lambRecall' || scene === 'lambEvidence') {
      const late = scene === 'lambEvidence';
      V.kylar.altar.storyStage = late ? 3 : 1;
      if (!late) delete V.feats.currentSave['Sancta Vexatio'];
      V.kylar.altar.researchDone = late ? ['library', 'temple', 'tape'] : [];
      for (const clue of ['attic', 'question', 'missingPages', 'letters', 'tape', 'tapeParents']) {
        if (late) memory.add('deadwood-reblooms:' + clue);
        else memory.delete('deadwood-reblooms:' + clue);
      }
    }
    if (scene === 'lambParents') {
      V.bus = 'kylarmanor';
      maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Kylar>><<person1>>');
    } else memory.add('deadwood-reblooms:parents');
    const dream = V.Romance.kylar.lost_lamb;
    if (scene === 'lambReturn') dream.endings = ['stay'];
    if (scene === 'lambFinal') dream.endings = ['stay', 'verdict'];
    if (target === 'Lost Lamb Memory') maplebirch.get('Romance')!.kylar.lostLamb.begin();
    if (target.endsWith('Talk')) {
      dream.endings = ['stay', 'verdict', 'main'];
      if (scene.startsWith('lambSydney')) {
        dream.sydney_talk = true;
        V.bus = 'schoollibrary';
        V.location = 'school';
      }
      if (scene === 'lambGwylan') {
        dream.gwylan_talk = true;
        V.location = 'forest_shop';
      }
    }
  } else if (target === 'Kylar Night Wake') V.Romance.kylar.night_scene = scene.slice(5).toLowerCase();
  else if (target === 'Kylar School') {
    V.schoolstate = 'lunch';
    V.daily.school.lunchEaten = 1;
    V.bus = maplebirch.npc.Schedule.get('Kylar').location === 'library' ? 'schoollibrary' : 'school';
    V.location = 'school';
    if (['kylarReturn', 'kylarRescue', 'kylarTogether'].includes(scene)) {
      V.badEndStats.push({
        source: 'Kylar Abduction',
        reasonStart: 'kylarAbduction',
        trackedStart: Time.date.timeStamp - 10 * TimeConstants.secondsPerDay,
        trackedEnd: Time.date.timeStamp - 9 * TimeConstants.secondsPerDay,
        reasonEnd: scene === 'kylarRescue' ? 'kylarAbductionRescued' : 'kylarAbductionLeave'
      });
    }
    if (scene === 'kylarConfession' || scene === 'kylarTogether') memory.record('deadwood-reblooms:confession', scene === 'kylarTogether' ? 'Kiss' : 'Ignore');
    if (scene === 'kylarBox') V.kylar.owlCamera = 'offered';
    else delete V.kylar.owlCamera;
    if (scene === 'kylarScold') memory.record('deadwood-reblooms:followed', 'Scold', 'preview' + Time.date.timeStamp);
    V.daily.kylar.deadwood_reblooms_study = scene === 'kylarWords' ? 'words' : 'notes';
  } else if (scene === 'kylarPrison') {
    C.npc.Kylar.state = 'prison';
    V.prison = { ...V.prison, kylar: { ...V.prison?.kylar, state: 'withPc' } };
  }
}

function whitney(scene: string) {
  Object.assign(C.npc.Whitney, { love: scene === 'whitneySide' ? 25 : 24, dom: 15, lust: 60 });
  V.whitneyromance = 1;
  V.location = 'flats';
  delete V.whitneyReunionScene;
  if (scene === 'whitneyRoom') {
    V.bus = 'flats';
    C.npc.Whitney.lust = 10;
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Whitney>><<person1>>');
    return;
  }
  if (['whitneyCell', 'whitneyDoor', 'whitneyRobin', 'whitneyGuard', 'whitneyBack'].includes(scene)) {
    C.npc.Whitney.state = 'dungeon';
    V.location = 'underground';
    V.undergroundbrothel = { ...V.undergroundbrothel, active: true, robin: scene === 'whitneyRobin' };
    V.skulduggery = 1000;
  } else {
    maplebirch.npc.memory('Whitney').add('deadwood-reblooms:rescued');
    const stage = ['whitneyAftercare', 'whitneyTurf', 'whitneyBikes', 'whitneySide'].indexOf(scene);
    if (stage >= 0) {
      Object.assign(V.Romance.whitney, {
        arc_stage: stage,
        arc_day: stage ? Time.days - 1 : -1,
        turf_choice: stage >= 2 ? 'fight' : ''
      });
    }
    V.schoolstate = stage >= 2 ? 'afternoon' : 'lunch';
    delete V.daily.whitney.deadwood_reblooms_ball;
  }
}

export default function preview(scene: string): string | undefined {
  const romance = maplebirch.get('Romance')!;
  if (scene === 'journal') {
    const sample = structuredClone(romance.defaults.state);
    const { robin, sydney, kylar, whitney } = sample;
    Object.assign(robin, { tutor: true, shop_stage: 'applied' });
    Object.assign(robin.investment, { agreed: true, next_settlement: Time.days + 3 });
    Object.assign(robin.temple, { stage: 'promised', temple_promised: 'Robin', faith_transition: 'doubt', hospital_stage: 'waiting', spear_seen: true });
    robin.temple.secret.stage = 'travelling';
    sydney.dorm = 'invited';
    Object.assign(sydney.estate, { access: 'invited', visit_day: Time.days + 1, visit_change: { from: Time.days, to: Time.days + 1, status: 'accepted' } });
    whitney.arc_day = whitney.pier_day = Time.days;
    Object.assign(kylar.lost_lamb, { endings: ['stay', 'verdict', 'main'], date: new DateTime(Time.startDate.year, 9, 3).timeStamp, note: 'stay-rain-hub', doubt: 15, notice: 5 });
    // 直接提供一条已存在的记忆，预览期间不触发 :npcMemory。
    const at = Time.date.timeStamp;
    const memories = { 'deadwood-reblooms:rescued': [{ at, first: at, count: 1 }] };
    Debug.journal('Romance', {
      Romance: sample,
      NPCName: V.NPCName.map(npc => (['Robin', 'Sydney', 'Whitney', 'Gwylan'].includes(npc.nam) ? { ...npc, init: 1, state: 'active', trauma: 0 } : npc)),
      maplebirch: { ...V.maplebirch, npc: { ...V.maplebirch.npc, whitney: { memories } } },
      robin: { romance: true, punishment: { current: 'none' }, hurt: { daysLeft: 0 }, locationOverride: { location: 'shop', during: [Time.hour] } },
      temple_spear_mission: 2,
      temple_chastity_timer: 0,
      asylumkeycard: 0,
      sydneyScience: 0,
      sydneySeen: ['deadwood-reblooms:science'],
      daily: { ...V.daily, sydney: { punish: 0 } },
      kylar: { altar: { storyStage: 3 } },
      per_npc: { ...V.per_npc, bishop: true },
      statFreeze: false,
      replayScene: false
    });
    return;
  }
  Debug.stop();
  if (scene === 'traits') {
    const { robin, kylar } = V.Romance;
    // 三个房租特质互斥。只开结局标记，不执行驱逐、清债或改动玩家贞洁状态。
    robin.bailey_defeated = true;
    kylar.lost_lamb.endings.pushUnique('stay', 'verdict', 'main');
    const { temple } = robin;
    temple.secret.first ||= V.templePromised === 'Sydney' ? 'Sydney' : 'Robin';
    temple.secret.stage = 'complete';
    temple.stage = 'promised';
    temple.temple_promised = 'Robin';
    temple.dual_promise = true;
    V.templePromised = 'Sydney';
    return;
  }
  if (/^(wren|remy|mason|charlie)/.test(scene)) {
    Debug.isolate(
      'Romance',
      /^(?:Swimming Lesson(?: Socialise)?|Mason (?:Pond(?: Chat| Flirt)?|Beside Pond|In Pond|Walk(?: Refuse)?)|Lake (?:Depths Ice|Shallows Ice|Waterfall)|Danc(?:e Studio(?: .*)?|ing (?:Lesson.*|Job Intro.*))|Smuggler Pub(?: Wren.*)?|Riding School(?: .*)?|Moor Abduction Remy|Street Van (?:Protest|Fight(?: Finish)?|Submit|Escape)|Livestock (?:Field|Barn|Intro.*|Return.*|Cell.*|Dig Escape|Escape Town)|Deadwood Reblooms (?:Company (?:Remy|Wren|Mason|Charlie).*|Mason Pool|Swimming .+|Remy Office|Property Invitation|Rural Invitation))$/
    );
    return courtship(scene);
  }
  const [target, time] = Debug.groups.get('Romance')!.routes[scene];
  if (scene === 'kylarPlay') {
    Debug.isolate('Kylar', /^English Play /, undefined, ['Sydney', 'Kylar']);
    clock(scene, time);
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Sydney'>><<initnpc 'Kylar'>><<endevent>>");
    V.sydneySeen.delete('Kylar manor');
    V.kylar.stockholm = false;
    V.location = 'school';
    V.bus = 'school';
    V.englishPlayReadiness = 40;
    V.skulduggery = V.athletics = 1000;
    V.eventskip = 1;
    return target.slice(1);
  }
  if (scene.startsWith('asylum') || scene === 'trauma' || scene === 'trail' || target.startsWith('Robin Asylum ')) return asylum(scene, target, time);
  const signal = scene === 'signal';
  if (signal) scene = 'secret';
  const kylar = /^(kylar|lamb)/.test(scene);
  const bully = scene.startsWith('whitney');
  const home = scene === 'home' || scene === 'unease';
  const uprising = target === 'Robin Bailey Reckoning';
  const rent = scene === 'pay' || scene === 'buyout';
  const date = new DateTime(Time.date);
  const day = Time.days;
  const exported = V.saveDetails.exported.days;
  const keys = [
    'robin',
    'Romance',
    'Finance',
    'sydney',
    'weatherObj',
    'CelestialAnomalies',
    'adultshopclerk',
    'asylumkeycard',
    'foodstuff',
    'sydneySeen',
    'sydneyScience',
    'sydneyLate',
    'sydneyromance',
    'schoolstate',
    'schoolevent',
    'schooleventtimer',
    'scienceprogression',
    'science',
    'adultshopopeningsydney',
    'temple_rank',
    'templePromised',
    'temple_calligraphy',
    'temple_spear_mission',
    'promiscuity',
    'ivoryWraith',
    'foresthunt',
    'laketeenspresent',
    'money',
    'balloonStand',
    'daily',
    'npcMemories',
    'bailey',
    'bus',
    'NPCList',
    'LifeSimulation',
    'loveInterest',
    'MoreLoveInterestsAndNPCAvatars',
    'awareness',
    'awarelevel',
    'loveInterest_message',
    'loveInterestAwareMessage',
    'orphan_hope',
    'orphan_reb',
    'asylumstate',
    'stress',
    'pain',
    'tiredness',
    'exposed',
    'location',
    'phase',
    'phase2',
    'player',
    'Breakthroughs',
    'underwater',
    'oxygen',
    'outside',
    'underwatercheck',
    'oxygenRecovery',
    'leftarm',
    'rightarm',
    'eventPoolOverride',
    'weekly',
    'confessionsTaken',
    'soup_kitchen_known',
    'attendant',
    'sydney_templeWork'
  ];
  if (kylar) keys.push('badEndStats');
  if (scene === 'kylarEscape') keys.push('feats', 'clothes', 'eventskip', 'currentLoveInterest');
  if (scene === 'rentNote') keys.push('currentLoveInterest', 'arousal', 'trackedArousal', 'trauma', 'traumagain', 'sexStats', 'handholding', 'stressgain');
  if (scene === 'kylarStalk' || scene === 'kylarConfront')
    keys.push('molestationstart', 'stalk', 'stalk_end', 'feetuse', 'position', 'combatgoal', 'combat', 'enemyanger', 'feats', 'trauma', 'traumagain', 'stressgain');
  if (scene === 'canteen') keys.push('sexstart', 'consensual', 'speechDisable', 'corruptionEvent', 'worn', 'arousal', 'trackedArousal', 'sexStats', 'fame');
  if (kylar || bully)
    keys.push('kylar', 'whitney', 'whitneyromance', 'prison', 'undergroundbrothel', 'whitneyReunionScene', 'skulduggery', 'wardrobes', 'wardrobe_location', 'worn', 'per_npc', 'schoolday');
  if (scene === 'meteor') keys.push('options');
  if (scene.startsWith('lamb')) keys.push('feats');
  if (scene === 'dream') keys.push('nightmaresSeen', 'nightmareTimer', 'nightmareNext', 'nightmareRedirect', 'activeNightmare', 'nightmareExit', 'feats');
  if (rent) keys.push('moneyStats', 'home_event_count', 'home_event_timer', 'feats', 'hoursGoneFromHome', 'childRecords', 'babyIntros', 'pregnancyStats');
  if (uprising) {
    keys.push(
      'home_event_count',
      'home_event_timer',
      'loft_known',
      'loft_upgrade',
      'hoursGoneFromHome',
      'worn',
      'trauma',
      'traumagain',
      'traumasaved',
      'stressgain',
      'hitstat',
      'arousal',
      'trackedArousal',
      'sleeptrouble',
      'fame',
      'feats',
      'sexStats',
      'phaselast'
    );
    keys.push('enemyhealth', 'enemyhealthmax', 'enemyanger', 'enemyangermax', 'enemyarousal', 'enemyarousalmax', 'enemystrength');
    keys.push(...Object.keys(V).filter(key => key.endsWith('bruise') || key.endsWith('actioncarry')));
  }
  const before = clone(Object.fromEntries(keys.filter(key => Object.hasOwn(V, key)).map(key => [key, V[key]])));
  const people = [
    'Robin',
    'Sydney',
    'Jordan',
    'Sirris',
    'Bailey',
    ...(home ? ['Adrian'] : []),
    ...(scene === 'dream' || kylar || scene.startsWith('sidepath') ? ['Kylar'] : []),
    ...(bully || scene === 'unease' ? ['Whitney'] : []),
    ...(scene === 'lambGwylan' ? ['Gwylan'] : [])
  ];
  const npcData = clone(V.maplebirch.npc);
  const npcs = people.map(name => clone(C.npc[name]));
  Debug.start(
    scene.startsWith('lamb') ? 'LostLamb' : kylar ? 'Kylar' : bully ? 'Whitney' : home ? 'RobinHome' : scene === 'dream' ? 'RobinDream' : 'Robin',
    scene === 'rentNote'
      ? /^(?:Deadwood Reblooms Robin Independent Note|Robin Romance|Robin Options)$/
      : rent
        ? /^(?:Orphanage|Rent Pay|Deadwood Reblooms (?:Robin Pays Rent|Orphanage Buyout(?: Finish)?))$/
        : uprising
          ? /^(?:Deadwood Reblooms Robin Bailey (?:Reckoning|Fight(?: Finish)?)|Orphanage)$/
          : kylar || bully
            ? /^(?:Deadwood Reblooms (?:Kylar |Whitney |Lost Lamb |Deviancy Mirror Kylar)|Manor |Kylar |Whitney |Underground Cell Lock|Underground Robin Escape Orphanage|Prison Kylar|Street Kylar Stalk|School Rear Courtyard|School Front Courtyard)/
            : /^(?:Deadwood Reblooms (?:Robin |Sydney |Sirris |Temple Confess |Shop Investment|Property |Finance Blackjack(?: Rules)?$)|Temple|Robin |Robin's|Sydney |Science |Canteen|School Library|Library Rental Counter|Balloon Stand|Lake|Asylum)/,
    () => {
      if (scene === 'kylarStalk' && V.stalk && V.NPCList[0]?.fullDescription === 'Kylar') maplebirch.SugarCube.Wikifier.wikifyEval('<<endcombat>>');
      if (scene === 'canteen' && V.combat === 1 && V.NPCList[0]?.fullDescription === 'Sydney') maplebirch.SugarCube.Wikifier.wikifyEval('<<endcombat>>');
      if (uprising && V.combat === 1 && V.phase === 'robin-reckoning-fight') maplebirch.SugarCube.Wikifier.wikifyEval('<<endcombat>>');
      if (scene === 'dream' && V.Romance.robin.temple.secret.dream.active) maplebirch.SugarCube.Wikifier.wikifyEval("<<deadwood-reblooms-secret-dream-wake 'interrupted'>>");
      if (kylar && V.Romance.kylar.lost_lamb.active) maplebirch.SugarCube.Wikifier.wikifyEval('<<unfreezePlayerStats>><<canvas-model-override "clear">>');
      for (const key of keys) if (!Object.hasOwn(before, key)) delete V[key];
      Object.assign(V, before);
      V.maplebirch.npc = npcData;
      people.forEach((name, i) => Object.assign(C.npc[name], npcs[i]));
      Time.setDate(date);
      V.saveDetails.exported.days = exported;
      maplebirch.SugarCube.Wikifier.wikifyEval(`<<run updateMoment(...${JSON.stringify(keys)}, "maplebirch", "NPCName", "timeStamp", "saveDetails")>>`);
    }
  );
  V.Romance = clone(romance.defaults.state);
  for (const name of people) maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc '" + name + "'>>");
  for (const name of people) C.npc[name].state = 'active';
  Object.assign(C.npc.Robin, { love: 100, dom: 95, trauma: 0, lust: 75, conviction: 75, doubt: 0 });
  const corrupt = ['corrupt', 'canteen', 'note', 'tease', 'secret', 'survey', 'dream', 'tension', 'cross'].includes(scene);
  Object.assign(C.npc.Sydney, { love: 120, lust: 75, purity: corrupt ? 10 : 90, corruption: corrupt ? 80 : 0 });
  const sydneyScene = ['late', 'transferLibrary', 'reschedule'].includes(scene) || /Sydney|Sirris|Science|Canteen/.test(target);
  if (kylar) partners('Kylar');
  else if (bully) partners('Whitney');
  else if (scene === 'sirris') partners();
  else if (scene === 'cross') partners('Sydney', 'Robin');
  else if (sydneyScene) partners('Sydney');
  else if (['folio', 'joint', 'penance', 'survey', 'secret', 'dream'].includes(scene)) partners('Robin', 'Sydney');
  else partners('Robin');
  V.player.virginity.temple = C.npc.Robin.virginity.temple = C.npc.Sydney.virginity.temple = true;
  V.sydney.rank = 'monk';
  V.temple_rank = 'monk';
  V.templePromised = '';
  V.daily.sydney.punish = 0;
  V.sydneySeen = V.sydneySeen.filter((id: string) => !['science', 'deadwood-reblooms:science', 'parent'].includes(id));
  if (scene !== 'morning' && scene !== 'sirris') V.sydneySeen.pushUnique('parent');
  V.sydneySeen.pushUnique('corruptroom');
  V.leftarm = V.rightarm = 0;
  V.underwater = V.underwatercheck = 0;
  V.oxygen = V.oxygenmax;
  delete V.oxygenRecovery;
  delete V.eventPoolOverride;
  V.stress = V.pain = V.tiredness = V.exposed = 0;
  clock(scene, time);
  if (signal) maplebirch.npc.memory('Robin').add('deadwood-reblooms:lakeSignal');
  else if (scene === 'secret') maplebirch.npc.memory('Robin').delete('deadwood-reblooms:lakeSignal');
  V.saveDetails.exported.days += Time.days - day;
  V.robin.hurt.daysLeft = 0;
  V.robin.punishment.current = 'none';
  V.balloonStand.robin.status = 'open';
  V.robin.money.savings = 900;
  V.robin.rent.pcPaysForRobin = false;
  V.robin.rent.missedPayments = 0;
  V.robin.christmas.invitedPcToUnwrap = false;
  V.money = Math.max(V.money, 100000);
  Object.assign(V.Romance.robin, { lemonade: 0, chocolate: 1, helped: ['lemonade', 'chocolate'], loan: 0 });
  if (home) {
    V.Finance.adrian.last_offence = '';
    delete V.robin.locationOverride;
    V.robin.stayedUp = undefined;
    Object.assign(C.npc.Adrian, { love: 60, rage: 0 });
    const estate = maplebirch.get('Finance')!.realEstate;
    V.Finance.real_estate.owned.high = true;
    delete V.Finance.real_estate.management.high;
    V.Finance.real_estate.residents = { high: [scene === 'unease' ? 'Whitney' : 'Robin', 'Adrian'] };
    estate.visit('high');
    return 'Deadwood Reblooms Property Household';
  }
  if (scene === 'rentNote') {
    partners();
    V.Romance.robin.self_rent = true;
    V.robin.locationOverride = { location: 'orphanage', during: [18, 19, 20] };
    Memories.Robin.add('confessionNoteRead');
    maplebirch.npc.memory('Robin').delete('deadwood-reblooms:friends');
    return 'Deadwood Reblooms Robin Independent Note';
  }
  if (scene === 'plans') {
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Robin>><<person1>>');
    V.robin.locationOverride = { location: 'orphanage', during: [18, 19, 20] };
    return 'Robin Options';
  }
  if (kylar) manor(scene, target);
  else if (bully) whitney(scene);
  else if (['lemonade', 'chocolate', 'savings'].includes(scene)) {
    V.robin.locationOverride = { location: scene === 'chocolate' ? 'park' : 'beach', during: [12, 13, 14, 15, 16] };
    if (scene === 'chocolate' || scene === 'lemonade') V.Romance.robin[scene] = 2;
  } else if (sydneyScene) sydney(scene, target);
  else robin(scene, target);
  return target.startsWith('*') ? target.slice(1) : 'Deadwood Reblooms ' + target;
}
