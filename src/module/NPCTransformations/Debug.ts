import type NPCTransformations from '../NPCTransformations';
import Debug from '../DeadwoodReblooms/Debug';
import defaults from '../Finance/Defaults';
import visit from '../MoreTransformations/Vampire/Debug';

export default class TransformationDebug {
  public constructor(private readonly forms: NPCTransformations) {}

  public prepare(scene: string): string | undefined {
    const daily = /^(home|sun|hunt|linen|pursuit|reunion|starved|cure|second|faded|mist|regret|well)(Robin|Sydney|Kylar)$/.exec(scene);
    const { kin } = this.forms;
    const names = kin.lines.names;
    const mixed = scene === 'both' || scene.startsWith('mixed');
    const companion = daily || mixed || names.includes(scene) || ['refusal', 'waking'].includes(scene);
    const vampire = companion ? maplebirch.get('MoreTransformations')?.vampire : undefined;
    const finance = maplebirch.get('Finance');
    const romance = maplebirch.get('Romance');
    if ((companion && !vampire) || (daily?.[1] === 'home' && !finance) || ((daily?.[1] === 'linen' || scene === 'bunk') && !romance)) return;

    const reunion = daily?.[1] === 'reunion';
    const last = reunion && Debug.testing('NPCTransformations') ? maplebirch.npc.memory(daily[2]).recall('deadwood-reblooms:kin-pursuit')?.data : undefined;
    Debug.stop();
    Debug.isolate(
      'NPCTransformations',
      /^(?:Moor|Temple (?:Sydney(?: Pray)?|Garden(?: (?:Join|Encourage) Sydney)?|Quarters)|Library Rental Counter|Robin Options|Robin's Room Entrance|Robin's Lemonade(?: Help)?|Kylar (?:Park|Walk In The Park(?: 2)?)|Manor Kylar|Deadwood Reblooms (?:Property (?:Home|Evening Together|Household)|Blood Companion|Vampire (?:Walk|Hunt|Quarry|Pursuit|Skirmish)|Sydney (?:Garden Work|Quarters Work|Dorm(?: Transformation)?)))$/,
      undefined,
      names
    );
    const tf = maplebirch.npc.Transformation;
    const name = daily?.[2] ?? (['refusal', 'waking'].includes(scene) ? 'Robin' : names.includes(scene) ? scene : 'Sydney');
    const memory = maplebirch.npc.memory(name);
    for (const key of ['divine', 'steadfast', 'kin', 'kin-sun', 'kin-request', 'kin-pursuit', 'blood', 'witness', 'witness-talk', 'kiln', 'kiln-reunion']) memory.delete('deadwood-reblooms:' + key);
    for (const form of ['angel', 'fallen', 'demon']) tf.clear('Sydney', form);
    if (finance) {
      const estate = V.Finance.real_estate;
      for (const residents of Object.values(estate.residents)) residents.delete(name);
      delete estate.outings.visits[name];
    }
    if (name === 'Robin') {
      V.robin.christmas.invitedPcToUnwrap = false;
      V.robin.reunion.whichToPlay = undefined;
      if (romance) V.Romance.robin = clone(romance.defaults.state.robin);
    } else if (name === 'Kylar') {
      V.kylar.stalking.inProgress = false;
      V.kylar.searchingForPc = false;
      const last = V.badEndStats.last();
      if (last?.source === 'Kylar Abduction' && !last.trackedEnd) V.badEndStats.pop();
    } else {
      delete V.sydneyChastityRemoveIntro;
      if (romance) {
        V.Romance.robin.temple.punish = null;
        V.Romance.sydney.estate.visit_day = -1;
      }
    }
    tf.clear(name, 'vampire');
    V.settings.transformDivineEnabled = true;
    V.ivoryWraith.mimic.npc = '';
    V.daily.sydney.punish = 0;
    Object.assign(V, {
      combat: 0,
      possessed: 0,
      eventforced: 0,
      outside: 0,
      stress: 0,
      exposed: 0,
      control: V.controlmax - 300,
      sydneyromance: 1,
      temple_rank: 'monk',
      englishPlay: 'none',
      eventskip: 1
    });
    delete V.nextPassage;
    delete V.nextPassageCheck;
    const target = vampire ? visit(vampire, 'vampire' + name) : 'Temple Sydney';
    if (!vampire) {
      Debug.partners(name);
      maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>><<unbindtemp>><<initnpc "Sydney">>');
      V.sydney.rank = 'monk';
      V.sydneySeen.pushUnique('initiate');
    }
    V.phase = 1;
    const npc = C.npc[name];
    Object.assign(npc, { init: 1, state: 'active', love: name === 'Kylar' ? 80 : 100, trauma: 0, rage: 0, lust: 0 });
    if (name === 'Sydney') {
      const demon = scene === 'demon' || scene === 'mixedDemon' || scene === 'cureSydney';
      const forgiven = scene === 'forgiven' || scene === 'mixedGrace';
      const fallen = forgiven || scene === 'fallen' || scene === 'both';
      npc.virginity.temple = !fallen && !demon;
      npc.purity = demon ? 0 : 100;
      npc.corruption = demon ? 50 : 0;
      if (fallen) tf.set(name, 'fallen', forgiven ? 3 : 1);
      else if (demon) tf.set(name, 'demon', 6);
      else tf.set(name, 'angel', scene === 'halo' ? 4 : 6);
    }
    if (vampire) {
      maplebirch.char.transformation.setTransform('vampire', 6);
      vampire.blood = 950;
      V.transformationParts.vampire.wings = 'hidden';
      V.foodstuff.bottled_blood.amount = 2;
      V.foodstuff.garlic_bulb.amount = 6;
      if (daily) {
        const scenario = daily[1];
        if (name === 'Robin') {
          if (scenario === 'mist') Memories.Robin.add('rapedPcUnderLandfillMist');
          else if (scenario === 'starved' && Memories.Robin.has('rapedPcUnderLandfillMist')) Memories.Robin.delete('rapedPcUnderLandfillMist');
        }
        const sun = daily[1] === 'sun';
        const linen = daily[1] === 'linen';
        const home = scenario === 'home';
        const hour = home ? 23 : sun ? (name === 'Sydney' ? 8 : 12) : linen ? 17 : name === 'Sydney' ? 21 : 19;
        const date = new DateTime(Time.year, sun || linen ? 7 : 12, 12, hour);
        if (home) date.addDays(4 - date.weekDay).addMinutes(50);
        else if (sun || linen) date.addDays(7 - date.weekDay);
        else if (date.weekDay === 7) date.addDays(2);
        const days = { starved: 4, mist: 4, faded: 7, cure: 1, second: 1, well: 1, sun: 1 }[scenario] ?? 2;
        Debug.date(new DateTime(date).addDays(-days));
        const event = { cure: 'hurt', second: 'receded', well: 'cured' }[scenario] ?? 'drank';
        memory.record('deadwood-reblooms:kin', event);
        if (scenario === 'regret') {
          memory.record('deadwood-reblooms:kin-pursuit', 'killed');
          memory.record('deadwood-reblooms:kin-pursuit', 'met');
        }
        if (reunion) memory.record('deadwood-reblooms:kin-pursuit', last && last !== 'met' ? last : 'apart');
        Debug.date(date);
        if (scenario !== 'well') tf.set(name, 'vampire', scenario === 'second' || scenario === 'faded' ? 1 : 2);
        Object.assign(V.MoreTransformations.vampire, { hunt: -1, trail: 0, cutting: null });
        vampire.blood = sun ? 850 : 400;
        if (name === 'Robin' && !sun) V.robin.loveMilestone = 5;
        if (home && finance) {
          if (name === 'Robin') delete V.robin.locationOverride;
          const estate = (V.Finance.real_estate = structuredClone(defaults.real_estate));
          estate.owned.danube = true;
          estate.residents.danube = [name];
          estate.outings.offer_day = estate.life.daily_day = Math.floor(Time.days);
          finance.realEstate.visit('danube');
          estate.meeting_resident = name;
          return 'Deadwood Reblooms Property Evening Together';
        }
        if (daily[1] === 'pursuit') {
          vampire.moor.trace();
          Object.assign(V, { physique: 8500, pain: 0, trauma: 0, tiredness: 0, arousal: 0, moor_hunt: 0 });
        }
        if (linen && romance) {
          V.temple_quarters = 40;
          delete romance.sydney.today.quarters;
          return 'Temple Quarters';
        }
        if (!sun) return target;
        V.outside = 1;
        V.worn.handheld = clone(setup.clothes.handheld[0]);
        if (V.worn.handheld_left) V.worn.handheld_left = clone(setup.clothes.handheld_left[0]);
        if (name === 'Robin') {
          V.bus = V.location = 'beach';
          V.robin.locationOverride = { location: 'beach', during: [12, 13] };
          return "Robin's Lemonade";
        }
        if (name === 'Kylar') {
          maplebirch.SugarCube.Wikifier.wikifyEval('<<generalWear "handheld" "umbrella">>');
          V.bus = V.location = 'park';
          V.daily.kylar.walkedInPark = false;
          return 'Kylar Park';
        }
        V.temple_garden = 40;
        if (!romance) return 'Temple Garden Encourage Sydney';
        delete romance.sydney.today.garden;
        return 'Temple Garden';
      }
      if (mixed) {
        memory.record('deadwood-reblooms:kin', 'drank');
        tf.set(name, 'vampire', 2);
        vampire.blood = 400;
      } else if (scene === 'waking') {
        Debug.date(Time.date.addSeconds(120));
        memory.record('deadwood-reblooms:kin', 'shared');
        Debug.date(Time.date.addSeconds(vampire.config.incubation * TimeConstants.secondsPerHour - 120));
      } else {
        memory.record('deadwood-reblooms:blood', 'fed', 1);
        memory.record('deadwood-reblooms:blood', 'fed', 2);
        if (scene === 'refusal') npc.trauma = 25;
        if (scene === 'Sydney') V.templePromised = 'Sydney';
      }
      return target;
    }
    if (scene !== 'bunk') Debug.date(new DateTime(Time.year, 9, 12, scene === 'halo' ? 8 : 21));
    if (scene === 'halo') {
      if (Time.weekDay === 1 || Time.weekDay === 7) Debug.date(Time.date.addDays(Time.weekDay === 1 ? 1 : 2));
      V.sydneySeen.pushUnique('library');
      return 'Library Rental Counter';
    }
    if (scene === 'bunk' && romance) {
      Debug.date(new DateTime(Time.year, 12, 25, 23));
      V.Romance.sydney.christmas_rest_year = Time.year;
      V.Romance.sydney.dorm = 'visited';
      V.daily.sydney.tf = 0;
      delete romance.sydney.today.touch;
      V.angel = 6;
      V.angelbuild = 50;
      V.transformationParts.angel.wings = 'default';
      return 'Deadwood Reblooms Sydney Dorm';
    }
    return 'Temple Sydney';
  }
}
