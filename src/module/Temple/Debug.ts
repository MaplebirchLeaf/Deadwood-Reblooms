import Debug from '../DeadwoodReblooms/Debug';
import type Temple from '../Temple';
import { investigations } from './Duties';

const templePassages =
  /^(?:Deadwood Reblooms (?:Temple|Priest|Ivory)|Temple(?: |$)|Soup Kitchen|Pub Music|Park$|Deadwood Reblooms (?:Robin Temple Cleaning|Sydney Quarters Work)|Hospital Bed$|Lake Shore$|Docks$|Lake Ruin|Town Hall (?:Projects Diving|Computer|Wait)|Museum|School Library|Robin's Room Entrance)/;

const wikify = (markup: string) => maplebirch.SugarCube.Wikifier.wikifyEval(markup);

function setTime(hour: number, weekday: number): void {
  const now = Time.date;
  const date = new DateTime(now.year, now.month, now.day).addDays((weekday + 7 - now.weekDay) % 7);
  Time.timeTravel(date.midnight);
  Time.setTime(hour, 0);
  Weather.set('clear', true, 360);
}

function baseTemple(rank: 'initiate' | 'monk' | 'priest' = 'monk'): void {
  wikify("<<initnpc 'Jordan'>><<endevent>><<clotheson>><<dry_full>>");
  Object.assign(V, {
    temple_entrance: 1,
    temple_rank: rank,
    grace: Math.max(V.grace ?? 0, 80),
    stress: 0,
    tiredness: 0,
    exposed: 0,
    overupperwet: 0,
    overlowerwet: 0
  });
  if (V.worn.face.type.includes('gag')) V.worn.face = clone(setup.clothes.face[0]);
  V.temple_cloister_progress = Math.max(V.temple_cloister_progress ?? 0, 1);
  V.daily.jordan.leftAfterRitualReport = false;
  V.ivoryWraith.hunt.progress = 0;
  V.foresthunt = 0;
  V.oxygen = V.oxygenmax;
  V.eventforced = 0;
  V.Temple.duties.enrolled = true;
}

function initConfessor(): void {
  if (!V.per_npc?.bishop) wikify("<<generateConfessor 1>><<saveNPC 0 'bishop'>><<endevent>>");
  V.temple_confessor_intro = 1;
}

export default class TempleDebug {
  public unrest?: number;

  public constructor(private readonly temple: Temple) {}

  public journal(): void {
    const sample = clone(this.temple.defaults.state);
    Object.assign(sample.choir, { joined: true, lead: true, bonus: 15000 });
    const { duties } = sample;
    duties.enrolled = true;
    duties.duty_day = Math.floor(Time.days);
    duties.rewards.push(...investigations);
    sample.virgo = 'watch';
    duties.case = { id: 'ritual', stage: 'field', clues: ['den-lead'], prepared: true, result: '' };
    duties.archive.pushUnique('deliveries');
    duties.bishop = 'accepted';
    duties.manor = 'accepted';
    sample.necklace.known = true;
    Debug.journal('Temple', {
      Temple: sample,
      temple_rank: 'priest',
      spear_vessel: 'temple',
      museumAntiques: { antiques: { antiqueivorynecklace: 'museum' } }
    });
  }

  public prepare(scene: string): string {
    Debug.stop();
    if (scene.startsWith('mist-')) {
      this.kiln('ritual-den');
      this.unrest = ['mist-quiet', 'mist-restless', 'mist-surge'].indexOf(scene);
      V.skulduggery = 250;
      V.Temple.duties.case!.clues.push('den-found');
      return 'Deadwood Reblooms Temple Cult Den Exterior';
    }
    if (scene.startsWith('cult-')) return this.captivity(scene.slice(5));
    if (scene.startsWith('virgo')) return this.virgo(scene);
    if (scene.startsWith('ritual-den')) return this.kiln(scene);
    Debug.isolate(
      'Temple',
      templePassages,
      [
        'Temple',
        'temple_entrance',
        'temple_rank',
        'temple_cloister_progress',
        'temple_confessor_intro',
        'temple_quarters',
        'temple_scriptorium_known',
        'attendant',
        'confessionsDone',
        'soup_kitchen_known',
        'grace',
        'spear_vessel',
        'museumAntiques',
        'antiqueMoney',
        'museumAntiqueJournalHints',
        'underwater',
        'ivoryWraith',
        'kylar',
        'sydney',
        'sydney_templeWork',
        'sydneySeen',
        'adultshopopeningsydney',
        'Romance',
        'npcMemories',
        'per_npc',
        'NPCList',
        'daily',
        'weekly',
        'weatherObj',
        'foresthunt',
        'eventforced',
        'eventskip',
        'bus',
        'oxygen',
        'exposed',
        'worn',
        'overupperwet',
        'overlowerwet',
        'stress',
        'tiredness',
        'money',
        'moneyStats',
        'pain',
        'history',
        'purity',
        'trauma',
        'fame',
        'housekeeping',
        'outside',
        'location',
        'phase'
      ],
      ['Jordan', 'River', 'Robin', 'Sydney', 'Ivory Wraith']
    );

    V.Temple = clone(this.temple.defaults.state);
    const { choir, duties, necklace } = V.Temple;
    const hours: Record<string, number> = {
      mass: 11,
      kitchen: 18,
      pub: 20,
      bishop: 21,
      'spear-witness': 21,
      monstrance: 21,
      'monstrance-street': 21,
      patrol: 21,
      'wraith-return': 22
    };
    setTime(hours[scene] ?? 14, scene === 'mass' ? 1 : scene === 'sydney-ordination' ? 7 : 3);
    baseTemple(scene === 'audition' ? 'initiate' : scene === 'patrol' ? 'priest' : 'monk');
    const step = investigations.findIndex(id => scene === id || scene.startsWith(id + '-'));
    if (step >= 0) {
      const id = investigations[step];
      duties.duties = 1;
      duties.rewards = investigations.slice(0, step);
      if (id !== 'echo') duties.archive.push('ward-notes');
      const clues = scene === id ? [] : ['rescued', 'den-lead', 'evacuated'];
      if (id === 'ritual' || id === 'crate') clues.push('departed', 'party-day:' + Math.floor(Time.days));
      duties.case = { id, stage: 'field', clues, prepared: true, result: '' };
      if (scene === 'ritual-release') {
        clues.push('den-found', 'den-humans-cleared', 'den-tentacles-cleared');
        return 'Deadwood Reblooms Temple Cult Den Release';
      }
      return id === 'ritual' ? 'Deadwood Reblooms Temple Ritual Site' : 'Deadwood Reblooms Temple Field';
    }
    switch (scene) {
      case 'audition':
        return 'Deadwood Reblooms Temple Choir Audition';
      case 'practice':
        choir.joined = true;
        return 'Deadwood Reblooms Temple Choir Practice';
      case 'mass':
        Object.assign(choir, { joined: true, singing: 500 });
        V.daily.massAttended = false;
        if (maplebirch.get('Romance')?.robin?.temple) {
          wikify("<<initnpc 'Robin'>><<endevent>>");
          C.npc.Robin.love = Math.max(C.npc.Robin.love, 60);
          Object.assign(V.Romance.robin.temple, { stage: 'member', choir: true, punish: null });
          V.Romance.robin.temple.mass.day = -1;
        }
        return 'Temple';
      case 'pub':
        if (!V.per_npc?.pubMusic) wikify("<<generate2>><<person2>><<saveNPC 1 'pubMusic'>><<endevent>>");
        wikify('<<loadNPC 1 pubMusic>><<person2>>');
        V.weekly.pubMusic = false;
        V.weekly.theft.pub = false;
        Object.assign(choir, { joined: true, singing: 500 });
        return 'Pub Music';
      case 'park':
        V.eventskip = 1;
        Object.assign(choir, { joined: true, singing: 500 });
        return 'Park';
      case 'office':
        return 'Deadwood Reblooms Temple Office';
      case 'quarters':
        V.temple_quarters = 50;
        return 'Temple Quarters';
      case 'kitchen':
        wikify("<<initnpc 'River'>><<endevent>>");
        V.soup_kitchen_known = 1;
        Memories.River.add('firstSoupKitchenMeeting');
        return 'Soup Kitchen';
      case 'archive':
        duties.bishop = 'accepted';
        duties.archive.pushUnique('deliveries');
        duties.rewards.pushUnique('crate');
        return 'Temple Scriptorium';
      case 'patrol':
        duties.patrol = { from: 'Temple Cloister', day: this.temple.duties.watchDay ?? Math.floor(Time.days), danger: true, partner: '', stage: 'ready' };
        return 'Deadwood Reblooms Priest Guard';
      case 'ordination':
        V.grace = 100;
        V.spear_vessel = 'temple';
        duties.rewards = [...investigations];
        duties.ordination_recommended = true;
        return 'Deadwood Reblooms Temple Ordination';
      case 'sydney-ordination':
        wikify("<<initnpc 'Sydney'>><<endevent>>");
        C.npc.Sydney.state = 'active';
        V.sydney.rank = 'monk';
        V.temple_rank = 'priest';
        duties.sydney_trained = true;
        V.daily.sydney.punish = 0;
        V.adultshopopeningsydney = false;
        return 'Deadwood Reblooms Temple Office';
      case 'bishop':
        initConfessor();
        Object.assign(duties, { bishop: 'copied', spear_questioned: false });
        V.spear_vessel = 'temple';
        return 'Deadwood Reblooms Temple Side Door';
      case 'spear-witness':
        initConfessor();
        duties.bishop = 'accepted';
        duties.spear_disclosure = 'sealed';
        V.spear_vessel = 'temple';
        return 'Deadwood Reblooms Temple Spear Witness';
      case 'monstrance':
      case 'monstrance-street':
        initConfessor();
        V.kylar.altar.storyStage = scene === 'monstrance' ? 2 : 3;
        duties.rewards = scene === 'monstrance' ? [...investigations] : ['echo', 'roots', 'crate'];
        duties.bishop = 'reported';
        return 'Deadwood Reblooms Temple Monstrance';
      case 'wraith-return':
        V.museumAntiques!.antiques.antiqueivorynecklace = 'found';
        V.ivoryWraith.necklace.takenBy = 'pc';
        V.antiqueMoney = 2000;
        return 'Deadwood Reblooms Ivory Necklace Return';
      case 'wraith-recovery':
        V.museumAntiques!.antiques.antiqueivorynecklace = 'museum';
        V.ivoryWraith.necklace.takenBy = 'pc';
        necklace.known = true;
        return 'Deadwood Reblooms Ivory Necklace Plan';
      default:
        return 'Temple';
    }
  }

  private captivity(scene: string): string {
    Debug.isolate(
      'Temple',
      /^(?:Deadwood Reblooms Temple Kiln |Temple(?: Jordan| Sydney)?$|Robin Options$|Avery Date Order$|Doctor Harper's Office$|Mansion Party Remy Greet$|Hospital Bed$|Library Rental Counter$|Robin's Room Entrance$|Deadwood Reblooms Property Evening Together$|Moor Abduction Remy Wake$|Livestock Intro|Lake Shore$|Moor$|Forest$|Domus Street$)/
    );
    V.Temple = clone(this.temple.defaults.state);
    if (V.combat) wikify('<<clotheson>><<endcombat>>');
    const nights = {
      'robin-game': 'Squares',
      'sydney-incense': 'Incense',
      pump: 'Pump',
      laundry: 'Laundry',
      double: 'Double'
    } as const;
    const night = nights[scene as keyof typeof nights];
    const days = scene === 'sydney-names' ? 7 : night || scene === 'long' ? 14 : 0;
    Debug.date(new DateTime(Time.year, Time.month, days ? 1 : Time.date.lastDayOfMonth - 5, 22));
    baseTemple('priest');
    wikify("<<initnpc 'Sydney'>><<initnpc 'Robin'>><<endevent>>");
    Object.assign(V, { pain: 0, arousal: 0, physique: 11000, willpower: 1000, skulduggery: 1000, athletics: 1000, english: 1000, spear_vessel: 'temple' });
    V.Temple.virgo = 'watch';
    V.Temple.duties.case = { id: 'ritual', stage: 'report', clues: ['den-lead'], prepared: true, result: 'withdrawn' };
    if (V.badEndStats.last()?.trackedEnd === undefined) V.badEndStats.pop();
    if (scene === 'lock' || scene === 'return') {
      V.leftarm = V.rightarm = 0;
      wikify('<<generalUndress "wardrobe" "handheld">>');
    }
    this.temple.virgo.spear.take();
    const companion = scene.startsWith('robin') || scene === 'drain' ? 'Robin' : scene.startsWith('sydney') || scene === 'lock' ? 'Sydney' : null;
    if (companion) {
      const partner = scene === 'robin-fear' || scene === 'sydney-prayer';
      Debug.partners(partner ? companion : 'None');
      V.robin.romance = partner && companion === 'Robin';
      V.templePromised = scene === 'sydney-prayer' ? 'Sydney' : '';
      if (companion === 'Robin') Object.assign(C.npc.Robin, { trauma: scene === 'robin-fear' ? 75 : 10, dom: scene === 'robin-pain' ? 70 : 35 });
      else Object.assign(C.npc.Sydney, { purity: scene === 'sydney-incense' ? 0 : scene === 'sydney-prayer' ? 90 : 30, corruption: scene === 'sydney-incense' ? 40 : 0, lust: 0 });
    }
    const origin = scene === 'raven' ? 'night_raven' : scene === 'breach' || scene === 'ritual' ? scene : 'kiln';
    if (['return', 'farm-return', 'rescue'].includes(scene)) Time.setTime(10, 0);
    const roll = scene === 'front' || scene.endsWith('-substitute');
    if (roll || scene === 'smoke' || scene === 'dream') {
      V.willpower = 250;
      if (maplebirch.get('Breakthroughs')) {
        V.Breakthroughs.traits.willpower = false;
        V.Breakthroughs.trinity.unlocked = false;
      }
      if (maplebirch.get('MoreTransformations')?.undead.active) maplebirch.char.transformation.setTransform('undead', 0);
    }
    if (roll || scene === 'robin-blame' || scene.endsWith('-question')) Time.setTime(17, 55);
    if (scene === 'smoke') Time.setTime(5, 55);
    if (scene === 'search') Time.setTime(11, 55);
    this.temple.captivity.start(origin, companion, scene !== 'laundry' && scene !== 'long');
    if (['return', 'farm-return', 'rescue'].includes(scene)) Debug.date(new DateTime(Time.date).addDays(3));
    const cell = V.Temple.captivity;
    const reunion = scene.split('-reunion-')[1];
    if (companion && reunion) {
      const memory = this.temple.core.npc.memory(companion);
      memory.delete('deadwood-reblooms:kiln');
      memory.delete('deadwood-reblooms:kiln-reunion');
      const together = reunion === 'together';
      const corrupt = reunion === 'recanted' || reunion === 'betrayed';
      Debug.partners(together ? companion : 'None');
      Object.assign(C.npc[companion], { state: 'active', love: 60 });
      const separated = reunion === 'hospital' || reunion === 'interrupted' || reunion === 'farm';
      if (!separated)
        Object.assign(cell, {
          parting: reunion === 'betrayed' ? 'first' : reunion === 'left' ? 'left' : 'together',
          plea: together || reunion === 'left' ? '' : reunion,
          penalty: reunion === 'covered' ? 'cold' : reunion === 'recanted' ? 'blind' : ''
        });
      Debug.date(new DateTime(cell.started).addDays(3).midnight.addHours(companion === 'Robin' ? 19 : 17));
      this.temple.captivity.finish(reunion === 'hospital' ? 'cultHospital' : reunion === 'interrupted' ? 'cultInterrupted' : reunion === 'farm' ? 'cultFarm' : 'cultDig');
      wikify('<<endevent>>');
      if (companion === 'Robin') {
        V.robin.romance = together;
        V.robin.locationOverride = { location: 'orphanage', during: [18, 19, 20] };
        if (together) C.npc.Robin.dom = 65;
        wikify('<<npc Robin>><<person1>>');
        return 'Robin Options';
      }
      Object.assign(C.npc.Sydney, { purity: corrupt ? 0 : 90, corruption: corrupt ? 50 : 0 });
      V.sydneyromance = together ? 1 : 0;
      V.templePromised = together ? 'Sydney' : '';
      if (together) V.sydneySeen.pushUnique('confessionRevealed');
      V.sydneySeen.pushUnique('initiate');
      V.sydney_templeWork = 'pray';
      V.sydneyChastityRemoveIntro = false;
      V.phase = 0;
      return 'Temple Sydney';
    }
    const prefix = 'Deadwood Reblooms Temple Kiln ';
    if (days) {
      Debug.date(new DateTime(cell.started).addDays(days));
      cell.bell = scene === 'long' ? Time.date.timeStamp : Time.date.midnight.addDays(1).addHours(6).timeStamp;
      cell.stage = 2;
      cell.lucidity = 65;
      if (night) {
        cell.night = night;
        cell.visits.push(night);
      }
      return prefix + (scene === 'sydney-names' ? 'Neighbour' : 'Cell');
    }
    switch (scene) {
      case 'robin-pain':
        V.pain = 75;
        return prefix + 'Neighbour';
      case 'robin-fear':
      case 'sydney-prayer':
        return prefix + 'Neighbour';
      case 'worn':
        Object.assign(cell, { strikes: 4, suspicion: 60, mask: 2 });
        break;
      case 'dream':
        V.arousal = Math.floor(V.arousalmax * 0.6);
        Object.assign(cell, { incense: 45, lucidity: 25 });
        break;
      case 'front':
      case 'robin-substitute':
      case 'sydney-substitute':
        Time.setTime(18, 0);
        Object.assign(cell, { strikes: 2, incense: 40, lucidity: 30, obey: 55, fear: 45, clarity: 45 });
        break;
      case 'blind':
      case 'chain':
      case 'gag':
        cell.strikes = ['blind', 'chain', 'gag'].indexOf(scene) + 2;
        this.temple.captivity.punish();
        return prefix + 'Sentence';
      case 'fight-fissure':
      case 'fight-guard':
        V.settings.tentaclesEnabled = scene === 'fight-fissure';
        Object.assign(cell, { strikes: 3, incense: 35, lucidity: 50, restraint: 'chain' });
        wikify("<<deadwood-reblooms-cult-place>><<deadwood-reblooms-kiln-engage 'fissure'>>");
        return prefix + 'Struggle';
      case 'smoke':
        Time.setTime(6, 0);
        V.arousal = Math.floor(V.arousalmax * 0.72);
        Object.assign(cell, { incense: 30, lucidity: 35 });
        break;
      case 'search':
        Time.setTime(12, 0);
        Object.assign(cell, { suspicion: 75, wire: true, records: true, obey: 45 });
        break;
      case 'fissure':
      case 'guard':
        V.settings.tentaclesEnabled = scene === 'fissure';
        Object.assign(cell, { stage: 2, night: 'Fissure' });
        break;
      case 'robin-question':
      case 'sydney-question':
        Time.setTime(18, 0);
        Object.assign(cell, { suspicion: 85, incense: 35, lucidity: 30, strikes: 2, fear: 65 });
        if (companion === 'Sydney') V.templePromised = 'Sydney';
        break;
      case 'eve':
        Debug.date(new DateTime(cell.moon).midnight.addHours(20));
        Object.assign(cell, { bell: cell.moon + 3600, stage: 2, mask: 2, incense: 50, lucidity: 35 });
        break;
      case 'robin-blame':
        Time.setTime(18, 0);
        cell.lookout = true;
        cell.lock = 100;
        break;
      case 'farm-return':
        Time.setTime(14, 0);
        Object.assign(cell, { stage: 2, incense: 45, mask: 2 });
        this.temple.captivity.finish('cultFarm');
        return 'Temple Jordan';
      case 'return':
        Time.setTime(14, 0);
        Object.assign(cell, { stage: 2, records: true, seal: true, route: 'cultFreight', parting: 'first', companion: 'Robin' });
        this.temple.captivity.finish('cultFreight');
        return 'Temple Jordan';
      case 'trial':
      case 'name':
        cell.stage = scene === 'name' ? 1 : 0;
        cell.night = 'Seal';
        return prefix + 'Hearing';
      case 'final':
        Debug.date(new DateTime(cell.moon));
        cell.stage = 2;
        break;
      case 'punishment':
        cell.suspicion = 100;
        break;
      case 'drain':
        Object.assign(cell, { wall: true, dig: 100 });
        break;
      case 'lock':
        cell.lock = 100;
        break;
      case 'freight':
        Object.assign(cell, { watch: 3, night: 'Truck' });
        break;
      case 'wraith':
      case 'wraith-seal':
        V.Temple.necklace.returned_once = true;
        V.ivoryWraith.state = 'haunt';
        V.ivoryWraith.hunt.sentAway = false;
        V.ivoryWraith.hunt.progress = 0;
        if (scene === 'wraith-seal') V.Temple.virgo = 'sealed';
        else {
          V.Temple.virgo = '';
          V.Temple.necklace.retaken = 1;
          V.ivoryWraith.necklace.takenBy = 'pc';
          V.museumAntiques!.antiques.antiqueivorynecklace = 'found';
        }
        cell.night = 'Wraith';
        break;
      case 'rescue':
        cell.signal = true;
        cell.bell = Time.date.midnight.addHours(12).timeStamp;
        break;
      case 'errand':
        cell.obey = 80;
        cell.seal = true;
        break;
      case 'transfer':
        return prefix + 'Stretcher';
      default:
        return prefix + 'Intake';
    }
    this.temple.captivity.wear();
    return prefix + 'Cell';
  }

  private kiln(scene: string): string {
    Debug.isolate('Temple', templePassages, undefined, [], () => {
      this.unrest = undefined;
    });
    if (V.combat) wikify('<<clotheson>><<endcombat>>');
    V.Temple = clone(this.temple.defaults.state);
    setTime(14, 1);
    baseTemple();
    const team = scene !== 'ritual-den';
    const clues = ['rescued', 'evacuated', 'den-lead', 'departed', 'party-day:' + Math.floor(Time.days)];
    Object.assign(V, { pain: 0, arousal: 0, physique: team ? 12000 : 3500, willpower: team ? 750 : 250, purity: team ? 850 : 300, skulduggery: 500 });
    if (team) {
      wikify("<<initnpc 'Sydney'>><<endevent>>");
      V.sydney.rank = 'monk';
      V.daily.sydney.punish = 0;
      C.npc.Sydney.state = 'active';
      C.npc.Sydney.virginity.temple = true;
      clues.push('help', 'party:Sydney', 'marks');
      const robin = maplebirch.get('Romance')?.robin;
      if (robin) {
        wikify("<<initnpc 'Robin'>><<endevent>>");
        V.robin.punishment.current = 'none';
        V.robin.hurt.daysLeft = 0;
        V.Romance.robin.asylum.status = 'home';
        Object.assign(C.npc.Robin, { state: 'active', trauma: 0, conviction: 60, doubt: 0 });
        C.npc.Robin.virginity.temple = true;
        Object.assign(V.Romance.robin.temple, { stage: 'member', vigil_result: 'passed', punish: null });
        clues.push('party:Robin', 'route');
      }
    }
    V.Temple.duties.archive.push('ward-notes');
    V.Temple.duties.rewards = ['echo', 'roots', 'crate'];
    V.Temple.duties.case = { id: 'ritual', stage: 'field', clues, prepared: team, result: '' };
    if (scene === 'ritual-den-guards') {
      V.settings.tentaclesEnabled = false;
      clues.push('den-found', 'den-humans-cleared');
      return 'Deadwood Reblooms Temple Cult Den Inner';
    }
    return 'Deadwood Reblooms Temple Cult Den Approach';
  }

  private virgo(scene: string): string {
    if (scene === 'virgo-tentacles') Debug.isolate('Temple', /^Arcade Tentacle Rape(?: Finish)?$/);
    else if (scene === 'virgo-cultist') Debug.isolate('Temple', /^Deadwood Reblooms Temple (?:Cult Den|Kiln) /);
    else Debug.isolate('Temple', /^(?:Deadwood Reblooms (?:Temple|Priest)|Temple(?: |$)|Lake Shore$|Skyscraper )/);
    V.Temple = clone(this.temple.defaults.state);
    setTime(21, 3);
    V.pain = 0;
    baseTemple('priest');
    V.spear_vessel = 'temple';
    Object.assign(V.Temple.duties, { rewards: [...investigations], spear_disclosure: 'sealed', spear_questioned: true, bishop: 'reported' });
    this.temple.virgo.spear.return();
    Object.assign(V, { avery_fate: '', auriga_scar: 0, physique: 10500, willpower: 850, arousal: 0, leftarm: 0, rightarm: 0 });
    if (scene === 'virgo-watch') return 'Temple Cloister';
    if (scene === 'virgo-island') {
      V.spear_vessel = 'held';
      V.Temple.duties.rewards = [];
    } else V.Temple.virgo = 'watch';
    if (scene !== 'virgo-guard') {
      V.worn.handheld = clone(setup.clothes.handheld[0]);
      V.carried.handheld = clone(setup.clothes.handheld[0]);
      this.temple.virgo.spear.take();
    }
    if (scene === 'virgo-tower' || scene === 'virgo-island') {
      V.phase = 0;
      Debug.skyscraper();
      return 'Skyscraper Party 15';
    }
    V.Temple.virgo = 'sealed';
    if (scene === 'virgo-tentacles') {
      V.settings.tentaclesEnabled = true;
      Object.assign(V, { location: 'arcade', outside: 0, molestationstart: 1 });
      return 'Arcade Tentacle Rape';
    }
    if (scene === 'virgo-cultist') {
      Object.assign(V, { location: 'forest', outside: 1 });
      V.Temple.duties.case = { id: 'ritual', stage: 'field', clues: ['rescued', 'evacuated', 'den-lead', 'den-found'], prepared: true, result: '' };
      wikify("<<deadwood-reblooms-temple-den-start 'ambush'>>");
      return 'Deadwood Reblooms Temple Cult Den Fight';
    }
    V.avery_fate = 'ascended';
    V.auriga_scar = 1;
    if (V.Finance) V.Finance.company.ascension.stage = 'recognized';
    if (scene === 'virgo-kiln') {
      V.Temple.necklace.returned_once = true;
      V.ivoryWraith.hunt.sentAway = false;
      V.Temple.virgo = 'keeper';
      V.eventskip = 1;
      return 'Lake Shore';
    }
    V.Temple.duties.patrol = { from: 'Temple Cloister', day: this.temple.duties.watchDay!, danger: true, partner: '', stage: 'ready' };
    return 'Deadwood Reblooms Priest Guard';
  }
}
