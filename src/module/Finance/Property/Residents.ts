import Invitations from '../../DeadwoodReblooms/Invitations';
import { home } from '../Rules';
import Debug from '../../DeadwoodReblooms/Debug';
import type { Property } from './Catalog';
import type { LocalizedText } from './Catalog';
import type RealEstate from './RealEstate';
import Profiles, { type HouseholdProfile, type NightDialogue, type ResidentProfile } from './Residents/Profiles';

export type Invitation = 'joined' | 'rekey' | 'resume' | 'full' | 'bed' | 'conflict';

const minutes = home.resident_minutes;
const housemates = ['Kylar', 'Sydney'];
const students = ['Kylar', 'Robin', 'Sydney', 'Whitney'];
type Action = keyof typeof minutes;

export default class Residents {
  public readonly config: Profiles;
  public readonly minutes = minutes;

  public constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {
    this.config = new Profiles(core);
  }

  public partner(name: string): boolean {
    if (housemates.includes(name)) return window.isLoveInterest(name) && window.isPossibleLoveInterest(name);
    if (name === 'Adrian') return Debug.testing('Adrian') || (this.core.npc.memory('Adrian').has('romance') && window.isLoveInterest(name));
    if (name === 'Tsukihan' && (!this.core.get('MoreTransformations') || !V.MoreTransformations.shrine.home_invited)) return false;
    return window.isLoveInterest(name) || (name === 'Avery' && !!V.averyromance && !V.Finance?.company?.avery?.business_only);
  }

  /** 地址偏好也适用于房屋被收回后的安置。 */
  private fits(name: string, id: string): boolean {
    const profile = this.config.town[name] ?? this.config.rural[name];
    return !!profile && (profile.homes?.includes(id) ?? !this.estate.rural.home(id));
  }

  public allows(id: string, name?: string): boolean {
    const management = V.Finance.real_estate.management[id];
    return this.estate.canVisit(id) && management?.auction_day == null && (!name || this.fits(name, id));
  }

  public members(id: string): string[] {
    const { residents, management } = V.Finance.real_estate;
    if (!this.estate.owns(id) || management[id]?.rented) return [];
    return (residents[id] ?? []).filter(name => this.fits(name, id) && this.partner(name));
  }

  /** 栖木与回廊只供歇脚，不占卧室。 */
  public occupants(id: string): string[] {
    return this.members(id).filter(name => !this.config.rural[name]?.visit.rest);
  }

  public town(id: string): ResidentProfile[] {
    return this.members(id).flatMap(name => this.config.town[name] ?? []);
  }

  public available(name: string): boolean {
    if (!Invitations.available(name)) return false;
    if (name === 'Whitney') return !Invitations.whitneyBusy;
    if (name === 'Avery') return !['party', 'party_prepare', 'date'].includes(V.avery_mansion?.schedule);
    if (name !== 'Sydney') return true;
    const sydney = this.core.get('Romance')?.sydney;
    return !sydney?.estateVisitActive && !sydney?.templeStay;
  }

  private get sydneyNight(): boolean {
    if (V.replayScene || (Time.hour >= 6 && Time.hour < 23)) return false;
    // 原版周六凌晨可能在店里，周六晚和周日住神殿。查住宅时不触发 sydneySchedule 里的学校结算。
    return Time.weekDay !== 1 && (Time.weekDay !== 7 || (Time.hour < 6 && V.adultshopopeningsydney !== true));
  }

  /** 接送和出行优先，平常只将住户的夜间休息地点改为同住住宅。 */
  public location(name: string, original: string): string {
    if (!V.Finance?.real_estate || V.replayScene) return original;
    const property = this.address(name);
    if (!property || !this.available(name)) return original;
    if (name === 'Robin' && (V.robin.locationOverride?.during?.includes(Time.hour) || V.robin.christmas.invitedPcToUnwrap || (Time.hour === 21 && V.robin.stayedUp))) return original;
    if (name === 'Whitney') {
      const visit = this.estate.outings.home(name, property.id);
      if (visit === false) return 'deadwood_reblooms_outing';
      return visit || (Time.hour < 7 && Time.dayState === 'night') ? 'deadwood_reblooms_home' : original;
    }
    const visit = this.estate.outings.location(name, property.id, original);
    if (visit) return visit;
    if (name === 'Robin' && (original === 'sleep' || (original === 'orphanage' && Time.hour >= 19))) return 'deadwood_reblooms_home';
    if (name === 'Kylar' && Invitations.kylarHome(original)) return 'deadwood_reblooms_home';
    return name === 'Sydney' && original === 'home' && this.sydneyNight ? 'deadwood_reblooms_home' : original;
  }

  public home(id: string, occupants?: ResidentProfile[]): ResidentProfile[] {
    if (this.estate.isFrozen(id)) return [];
    return (occupants ?? this.town(id)).filter(profile => {
      if (!this.available(profile.id)) return false;
      if (profile.id === 'Robin' || profile.id === 'Kylar') return this.core.npc.Schedule.get(profile.id).location === 'deadwood_reblooms_home';
      if (profile.id === 'Whitney') return this.location('Whitney', 'flats') === 'deadwood_reblooms_home';
      if (profile.id === 'Wren') {
        if (Time.hour >= 7 && Time.hour < 22) return false;
        return !V.wren.heist.tonight && V.location !== 'prison' && !/^(Estate Cards |Wren Heist )/.test(V.passage) && !this.core.get('Finance')!.casino.wrenExpected && this.estate.canVisit(id);
      }
      const visit = this.estate.outings.home(profile.id, id);
      if (visit !== null) return visit;
      switch (profile.id) {
        case 'Sydney':
          return this.sydneyNight;
        case 'Adrian':
          return Debug.testing('Adrian') || this.core.npc.Schedule.get('Adrian').location === 'deadwood_reblooms_home';
        case 'Mason':
          return Time.hour >= 21 || Time.hour < 7;
        case 'Avery':
          return Time.hour >= 22 || Time.hour < 6;
        default:
          return false;
      }
    });
  }

  public address(name: string, includeFrozen = false): Property | undefined {
    return this.estate.properties.find(home => (includeFrozen || !this.estate.isFrozen(home.id)) && this.members(home.id).includes(name));
  }

  public prune(): void {
    for (const [id, names] of Object.entries(V.Finance.real_estate.residents)) {
      const members = this.members(id);
      for (const name of names) if (!members.includes(name)) this.remove(name, id);
      const sharing = V.Finance.real_estate.management[id]?.sharing;
      // 另一人可能已经答应，却还没拿钥匙。分手后不能沿用那次答复。
      if (sharing?.length && (!V.kylar.stockholm || !housemates.every(name => this.partner(name)))) sharing.length = 0;
    }
  }

  public refusal(names: readonly string[], id?: string): string | null {
    if (names.length < 2) return null;
    if (names.includes('Adrian')) {
      for (const name of ['Robin', 'Sydney', 'Kylar']) if (names.includes(name)) return name;
      if (C.npc.Adrian.rage >= 10 || V.Finance.adrian.last_offence) return 'Adrian';
    }
    const conflict = Invitations.conflict(names);
    if (conflict) return conflict;
    if (id && names.includes('Kylar') && names.includes('Sydney')) {
      if (!V.kylar.stockholm) return 'Kylar';
      const sharing = V.Finance.real_estate.management[id]?.sharing ?? [];
      if (!sharing.includes('Kylar')) return 'Kylar';
      if (!sharing.includes('Sydney')) return 'Sydney';
    }
    return null;
  }

  public canDiscuss(name: string, id: string): boolean {
    if (!housemates.includes(name) || !this.available(name) || !V.kylar.stockholm || Invitations.conflict(housemates)) return false;
    if (this.estate.life.interrupted) return false;
    const property = this.estate.config(id);
    if (!property || !this.allows(id, name) || property.resident_capacity < 2 || !property.rooms.guest || !this.estate.furniture.doubleBed(id)) return false;
    const members = this.members(id);
    return members.length > 0 && members.every(npc => housemates.includes(npc)) && housemates.every(npc => this.partner(npc) && C.npc[npc].state === 'active');
  }

  public agree(name: string, id: string): boolean {
    if (!this.canDiscuss(name, id)) return false;
    const sharing = (this.estate.managementFor(id).sharing ??= []);
    if (sharing.includes(name)) return false;
    sharing.push(name);
    V.Finance.real_estate.household_message = { name, property: id, result: 'agreed', refused_by: null };
    return true;
  }

  public offer(name: string, id: string): { result: Invitation; refused_by: string | null } | undefined {
    const home = this.estate.config(id);
    if (!home || !V.Finance?.real_estate || !this.allows(id, name) || !this.partner(name)) return;
    const guest = this.config.rural[name];
    const names = this.members(id);
    if (guest ? !this.estate.rural.canAsk(guest) : !this.available(name)) return;
    const lock = name === 'Remy' && this.estate.rural.sluice.lock;
    if (lock === 'changed' || lock === 'today') return;
    if (names.includes(name)) {
      if (name === 'Remy' && this.estate.rural.sluice.paused) return { result: 'resume', refused_by: null };
      return;
    }
    if (!guest?.visit.rest && this.occupants(id).length >= home.resident_capacity) return { result: 'full', refused_by: null };
    if (!guest && !this.estate.furniture.doubleBed(id)) return { result: 'bed', refused_by: null };
    const refusedBy = guest ? this.estate.rural.refusal(name, names) : this.refusal([...names, name], id);
    return { result: refusedBy ? 'conflict' : lock === 'ready' ? 'rekey' : 'joined', refused_by: refusedBy };
  }

  public invite(name: string, id: string): Invitation | undefined {
    this.prune();
    const offer = this.offer(name, id);
    if (!offer) return;
    const state = V.Finance.real_estate;
    const joining = offer.result === 'joined' || offer.result === 'rekey';
    let moved = false;
    if (joining) {
      for (const other of Object.keys(state.residents)) if (other !== id && this.remove(name, other)) moved = true;
      (state.residents[id] ??= []).push(name);
    }
    if (name === 'Remy' && (joining || offer.result === 'resume')) this.estate.rural.sluice.invite();
    state.household_message = { name, property: id, ...offer };
    if (moved && housemates.includes(name)) state.household_message.result = 'moved';
    return offer.result;
  }

  private remove(name: string, id: string): boolean {
    const estate = V.Finance.real_estate;
    const names = estate.residents[id];
    if (!names?.includes(name)) return false;
    estate.residents[id] = names.filter(resident => resident !== name);
    if (estate.visiting === id && estate.meeting_resident === name) estate.meeting_resident = null;
    this.estate.outings.clear(id, name);
    if (estate.management[id]) estate.management[id].sharing = [];
    return true;
  }

  public leave(name: string, id: string): boolean {
    if (!this.remove(name, id)) return false;
    V.Finance.real_estate.household_message = this.config.rural[name] ? null : { name, result: 'left', refused_by: null };
    return true;
  }

  public relocate(id: string): Property | undefined {
    const displaced = this.members(id).filter(name => !this.config.rural[name]);
    const { residents } = V.Finance.real_estate;
    residents[id] = [];
    this.estate.managementFor(id).sharing = [];
    if (!displaced.length) return;
    const destination = this.estate.properties.find(
      home =>
        home.id !== id &&
        !residents[home.id]?.length &&
        home.resident_capacity >= displaced.length &&
        displaced.every(name => this.allows(home.id, name)) &&
        this.estate.furniture.doubleBed(home.id) &&
        !this.refusal(displaced, home.id)
    );
    if (destination) residents[destination.id] = displaced;
    return destination;
  }

  /** 同一晚只对第一次私聊作出反应。图书馆的事只影响悉尼。 */
  public jealousy(pair: string) {
    const names = pair.split(':');
    if (!names.includes('Kylar')) return;
    const other = names.find(name => name !== 'Kylar')!;
    const id = `${this.estate.current!.id}:${Time.days}:${pair}`;
    const saw = (name: string) => this.core.npc.memory(name).recall('deadwood-reblooms:aside')?.id === id;
    const kylarSaw = saw('Kylar');
    const otherSaw = saw(other);
    const tense = !kylarStatus('Calm') || (other === 'Sydney' && !!V.daily.kylar.libraryJealousy);
    const rooms = this.core.npc.memory('Kylar').recall('deadwood-reblooms:rooms');
    return { id, other, kylarSaw, otherSaw, tense, react: tense && !kylarSaw && !otherSaw && rooms?.id !== id };
  }

  /** 只看最近一周。一次私聊由留在门外的人记住，另一人也聊过就不算偏心。 */
  public history(home: string, pair: string, day = Time.days) {
    const names = pair.split(':');
    const memories = names.map(name => this.core.npc.memory(name));
    const choices = new Map(memories[0].history('deadwood-reblooms:rooms').map(entry => [entry.id, entry.data]));
    const nights = memories.map(memory => new Set(memory.history('deadwood-reblooms:aside').map(entry => entry.id)));
    const settled = choices.get(`${home}:${day}:${pair}`) === 'truce';
    // 家里还可以轮流聊，到了学校才把昨晚的选择算进去。
    const last = day === Time.days ? day - 1 : day;
    let leftOut = '';
    let apart = 0;
    let solo = 0;
    for (let i = last; i > last - 7; i--) {
      const id = `${home}:${i}:${pair}`;
      const choice = choices.get(id);
      if (choice === 'truce') break;
      if (choice === 'apart') {
        if (solo) break;
        apart++;
        if (apart === 3) break;
        continue;
      }
      const first = nights[0].has(id);
      const second = nights[1].has(id);
      if (!first && !second) continue;
      if (apart || (first && second)) break;
      const waiting = first ? names[0] : names[1];
      if (leftOut && leftOut !== waiting) break;
      leftOut = waiting;
      solo++;
      if (solo === 2) break;
    }
    return { settled, distant: apart === 3, leftOut: solo === 2 ? leftOut : '' };
  }

  public decide(home: string, pair: string, choice: 'apart' | 'truce'): boolean {
    if (!this.estate.canGather(home, pair)) return false;
    const names = pair.split(':');
    if (choice === 'truce' && names.some(name => (name === 'Robin' || name === 'Sydney') && this.core.get('Temple')?.captivity.reunion(name))) return false;
    const id = `${home}:${Time.days}:${pair}`;
    const [first, second] = names.map(name => this.core.npc.memory(name));
    if (!first.record('deadwood-reblooms:rooms', choice, id)) return false;
    second.record('deadwood-reblooms:rooms', choice, id);
    if (choice === 'apart') this.rememberDispute(home, pair);
    return true;
  }

  public rememberDispute(home: string, pair: string): void {
    const names = pair.split(':');
    if (names.every(name => students.includes(name))) {
      for (const name of names) this.core.npc.memory(name).record('deadwood-reblooms:dispute', pair, `${home}:${Time.days}`);
    }
  }

  /** 同住双方都记得当晚的争执才接续。原版已给出的选项决定谁在场。 */
  public atSchool() {
    if (!Time.schoolDay || this.estate.life.interrupted || V.exposed > 0 || V.stress >= V.stressmax) return;
    const mod = this.core.get('DeadwoodReblooms')!;
    const maths = V.passage === 'Maths Lesson';
    const library = V.passage === 'School Library';
    if (maths) {
      if (V.schoolstate !== 'second' || V.whitneymaths !== 'seat' || !mod.link('Maths Lesson Socialise')) return;
    } else if (library) {
      if (T.sydney_location !== 'library' || !mod.link('Library Rental Counter') || !mod.link('Kylar Library')) return;
    } else {
      if (V.passage !== 'Canteen' || V.schoolstate !== 'lunch' || V.daily.school.lunchEaten || !mod.link('Canteen Lunch')) return;
      if (mod.link('Canteen Lunch Intervene') || mod.link('Canteen Robin Whitney') || mod.link('Canteen Lunch Robin CD 1')) return;
    }

    const day = Time.days - 1;
    for (const [home, names] of Object.entries(V.Finance.real_estate.residents)) {
      if (names.length !== 2 || !names.every(name => students.includes(name))) continue;
      const pair = [...names].sort().join(':');
      const id = `${home}:${day}`;
      const memories = names.map(name => this.core.npc.memory(name));
      const disputes = memories.map(memory => memory.recall('deadwood-reblooms:dispute'));
      if (!disputes.every(dispute => dispute?.id === id && dispute.data === pair)) continue;
      if (!this.allows(home) || this.members(home).length !== 2 || !names.every(name => this.available(name))) continue;
      if (names.includes('Robin') && this.core.get('Romance')?.robin.schedule.temple()) continue;
      if (library && pair !== 'Kylar:Sydney') continue;
      if (!maths && !library && names.some(name => name !== 'Whitney' && !mod.link('Canteen Lunch ' + name))) continue;

      const event = id + ':' + pair;
      const whitney = names.includes('Whitney') && this.core.npc.memory('Whitney');
      if (maths) {
        if (!whitney || !whitney.record('deadwood-reblooms:maths', pair, event)) continue;
      } else {
        // 图书馆和食堂只续一次，两人都记得这次碰面。
        if (memories.some(memory => memory.recall('deadwood-reblooms:lunch')?.id === event)) continue;
        for (const memory of memories) memory.record('deadwood-reblooms:lunch', pair, event);
      }
      const message = !maths && whitney && whitney.recall('deadwood-reblooms:maths')?.id === event;
      const apart = V.Finance.real_estate.life.days[`apart:${home}:${pair}`] === day;
      const talked = memories.flatMap(memory => {
        const aside = memory.recall('deadwood-reblooms:aside');
        return aside?.id === event ? [aside.data] : [];
      });
      return { pair, maths, message, apart, talked, ...this.history(home, pair, day) };
    }
  }

  public welcome(name: string): LocalizedText {
    const { welcome } = this.config.town[name];
    if (name !== 'Kylar') return welcome;
    const stay = Invitations.kylarAbduction;
    const confession = this.core.npc.memory(name).recall('deadwood-reblooms:confession');
    const past = stay && (!confession || stay.at > confession.at) ? stay.reply : confession?.data;
    return typeof past === 'string' ? (welcome.after?.[past] ?? welcome) : welcome;
  }

  public activity({ id, activity }: HouseholdProfile): LocalizedText {
    const npc = C.npc[id];
    if (!npc) return activity.usual;
    if (activity.guarded && this.guarded(id)) return activity.guarded;
    return npc.love >= (activity.affection?.fond ?? 55) ? activity.fond : activity.usual;
  }

  public night({ id, night }: ResidentProfile): NightDialogue {
    return night.uneasy && this.guarded(id) ? night.uneasy : night;
  }

  public canBathe(id: string): boolean {
    return (
      this.estate.life.available &&
      !window.pcAreArmsBound('any') &&
      !this.guarded(id) &&
      this.stage(id) >= 2 &&
      this.estate.life.free(id, 20) &&
      this.estate.canIntimate(id, this.estate.current?.id, 'bath')
    );
  }

  public get robinBath(): 'quiet' | 'late' | 'shy' | 'close' {
    if (C.npc.Robin.trauma >= 10) return 'quiet';
    if (Time.hour >= 23 || Time.hour < 6) return 'late';
    if ((V.Finance.real_estate.life.bonds.Robin ?? 0) < 5 || C.npc.Robin.love < 60) return 'shy';
    return 'close';
  }

  public canFlirt(id: string): boolean {
    const npc = C.npc[id];
    const profile = this.config.town[id] ?? this.config.rural[id];
    if (!this.estate.life.available || !npc || npc.love < (profile?.activity.affection?.flirt ?? 40) || this.guarded(id) || window.pcAreArmsBound('both') || !this.here(id)) return false;
    if (id !== 'Sydney') return npc.lust >= 35;
    window.statusCheck('Sydney');
    return T.sydneyStatus?.endsWith('Lust') ?? false;
  }

  public here(id: string): boolean {
    const property = this.estate.current;
    if (!property) return false;
    const guest = this.config.rural[id];
    return guest ? guest.homes[0] === property.id && this.estate.rural.present(id) : this.estate.household.home.some(profile => profile.id === id);
  }

  private guarded(id: string): boolean {
    if (id === 'Adrian') return C.npc.Adrian.rage > 0;
    if (id === 'Robin') return C.npc.Robin.trauma >= 20;
    if (id === 'Whitney') return C.npc.Whitney.dom >= 15 && C.npc.Whitney.love < 25;
    if (id === 'Kylar') return C.npc.Kylar.rage >= 60;
    if (id === 'Avery') return V.averyragerevealed === 1 && C.npc.Avery.rage >= 20;
    if (id === 'Mason') return !!this.core.get('Romance')?.courtship.mason.reserved;
    if (id === 'Remy') return C.npc.Remy.love < 40 || this.core.get('Romance')?.courtship.remy.privateVisit === false;
    if (id === 'Eden') return C.npc.Eden.lust >= 40 && C.npc.Eden.love < 40;
    return false;
  }

  public bond(id: string): void {
    const { bonds } = V.Finance.real_estate.life;
    bonds[id] = (bonds[id] ?? 0) + 1;
  }

  public stage(id: string): 1 | 2 | 3 {
    const npc = C.npc[id];
    if (!npc) return 1;
    const count = V.Finance.real_estate.life.bonds[id] ?? 0;
    const affection = (this.config.town[id] ?? this.config.rural[id])?.activity.affection;
    if (count >= 5 && npc.love >= (affection?.close ?? 60) && npc.lust >= 25 && (id === 'Wren' ? false : !this.guarded(id))) return 3;
    if ((count >= 2 || (count === 1 && npc.love >= (affection?.fond ?? 55))) && id !== 'Wren') return 2;
    return 1;
  }

  /** 这些住户熟悉住处之前，会对卧室之外的邀请有所保留。 */
  public reserved(id: string): boolean {
    return ['Robin', 'Sydney', 'Mason', 'Kylar', 'Avery', 'Adrian'].includes(id) && this.stage(id) === 1;
  }

  public canAct(id: string, action: Action): boolean {
    if (!this.estate.life.available || !this.here(id) || !this.estate.life.free(id, minutes[action])) return false;
    const day = V.Finance.real_estate.life.days[`${id}:${action}`];
    if (day === Time.days || window.pcAreArmsBound('both')) return false;
    const stage = this.stage(id);
    if (action === 'daily') return stage >= 2 && !!(this.config.town[id] ?? this.config.rural[id])?.activity.moments?.length;
    if (window.pcAreArmsBound('any')) return false;
    if (id === 'Whitney' && this.estate.household.home.some(resident => resident.id !== id)) return false;
    if (action === 'kiss') return stage >= 2 && !V.daily.no_sing && !V.worn.face.type.includes('gag') && window.hasSexStat('promiscuity', 2);
    if (action === 'tease') return stage === 3 && window.hasSexStat('promiscuity', 3);
    return stage === 3 && V.exposed >= 1 && window.hasSexStat('exhibitionism', 3);
  }

  public act(id: string, action: Action, home: string): boolean {
    if (this.estate.current?.id !== home || !this.canAct(id, action)) return false;
    V.Finance.real_estate.life.days[`${id}:${action}`] = Time.days;
    return true;
  }
}
