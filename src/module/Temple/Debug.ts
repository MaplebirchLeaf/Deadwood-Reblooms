import Debug from '../DeadwoodReblooms/Debug';
import type Temple from '../Temple';
import { investigations } from './Duties';

const templePassages =
  /^(?:Deadwood Reblooms (?:Temple|Priest|Ivory)|Temple(?: |$)|Soup Kitchen|Pub Music|Park$|Deadwood Reblooms (?:Robin Temple Cleaning|Sydney Quarters Work)|Lake Shore$|Docks$|Lake Ruin|Town Hall (?:Projects Diving|Computer|Wait)|Museum|School Library|Robin's Room Entrance)/;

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

  private kiln(scene: string): string {
    Debug.isolate('Temple', templePassages);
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
    Debug.isolate('Temple', /^(?:Deadwood Reblooms (?:Temple|Priest)|Temple(?: |$)|Lake Shore$|Skyscraper )/);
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
      wikify('<<generalUndress "wardrobe" "handheld">>');
      this.temple.virgo.spear.take();
    }
    if (scene === 'virgo-tower' || scene === 'virgo-island') {
      V.phase = 0;
      Debug.skyscraper();
      return 'Skyscraper Party 15';
    }
    V.avery_fate = 'ascended';
    V.auriga_scar = 1;
    if (V.Finance) V.Finance.company.ascension.stage = 'recognized';
    if (scene === 'virgo-kiln') {
      V.Temple.virgo = 'keeper';
      V.eventskip = 1;
      return 'Lake Shore';
    }
    V.Temple.virgo = 'sealed';
    V.Temple.duties.patrol = { from: 'Temple Cloister', day: this.temple.duties.watchDay!, danger: true, partner: '', stage: 'ready' };
    return 'Deadwood Reblooms Priest Guard';
  }
}
