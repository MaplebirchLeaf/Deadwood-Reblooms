import type Finance from '../../../Finance';
import type RealEstate from '../RealEstate';

const names = ['Robin', 'Kylar', 'Whitney', 'Sydney', 'Avery', 'Remy', 'Harper', 'Leighton', 'Quinn'] as const;
export type Guest = (typeof names)[number];

export default class Guests {
  public constructor(
    private readonly finance: Finance,
    private readonly estate: RealEstate
  ) {}

  public get capacity(): number {
    return this.estate.current?.id === 'cliff' ? 3 : 5;
  }

  public get list(): Guest[] {
    return names.filter(name => this.known(name));
  }

  public invite(name: Guest): boolean {
    const { banquet } = V.Finance.real_estate;
    if (!this.estate.banquet.valid || banquet.stage !== 'plan' || !this.known(name)) return false;
    const selected = banquet.invited;
    if (selected.includes(name)) {
      banquet.invited = selected.filter(guest => guest !== name);
      return true;
    }
    if (selected.length >= this.capacity || this.estate.residents.refusal([...selected, name])) return false;
    selected.push(name);
    return true;
  }

  public get seated(): Guest[] {
    return V.Finance.real_estate.banquet.arrived.filter(name => !V.Finance.real_estate.banquet.left.includes(name));
  }

  /** 已经离席的宾客当天不会重新入席，读档沿用这份名单。 */
  public check(): Guest[] {
    if (!['reception', 'dinner', 'farewell'].includes(V.Finance.real_estate.banquet.stage) || V.replayScene || V.statFreeze || V.frozenValues) return [];
    const departed = this.seated.filter(name => !this.willing(name));
    V.Finance.real_estate.banquet.left.push(...departed);
    return departed;
  }

  private known(name: Guest): boolean {
    const id = this.estate.current?.id;
    if (id && this.estate.residents.town(id).some(resident => resident.id === name)) return true;
    const company = this.finance.company;
    const business = !!V.Finance.company.name && (company.partner || company.shareholders.director || company.shareholders.controller);
    // 顶楼见过的三人可以公事相邀，不授予约会或同居资格。
    if (business && V.Finance.real_estate.banquet.formal && ['Avery', 'Remy', 'Harper'].includes(name) && company.ascension.pulse) return true;
    switch (name) {
      case 'Robin':
      case 'Sydney':
      case 'Whitney':
      case 'Kylar':
        return C.npc[name].init === 1 && (window.isLoveInterest(name) || C.npc[name].love >= 40);
      case 'Avery':
        return ((V.averydateattended === 1 || (V.dateCount?.Avery ?? 0) > 0) && window.isLoveInterest('Avery')) || (business && V.Finance.company.avery.talk_day >= 0);
      case 'Remy':
        return Memories.Remy.has('metAtRidingSchool') && V.Romance?.remy?.romance === true;
      case 'Harper':
        return Memories.Harper.has('metAtAverysParty') && business;
      case 'Leighton':
      case 'Quinn':
        return business && V.avery_cards_intro === 1 && C.npc[name]?.init === 1;
      default:
        return false;
    }
  }

  public present(name: Guest): boolean {
    const npc = C.npc[name];
    if (!npc || npc.init !== 1 || !['active', 'rescued'].includes(npc.state)) return false;
    if (name === 'Avery') return !V.avery_injury && !['away', 'party', 'party_prepare', 'date'].includes(V.avery_mansion?.schedule) && !['fallen', 'kicked'].includes(V.avery_fate);
    if (name === 'Remy') return !V.Romance?.remy?.ended && !['party_prepare', 'party'].includes(V.avery_mansion?.schedule);
    if (name === 'Robin' || name === 'Sydney') return this.estate.residents.available(name);
    if (name === 'Leighton') return V.pillory?.tenant?.special?.name !== 'Leighton';
    return true;
  }

  public willing(name: Guest, remaining = 0): boolean {
    const { plan } = V.Finance.real_estate.outings;
    if (!this.known(name) || !this.present(name)) return false;
    const outings = this.estate.outings;
    if (outings.live && plan?.name === name && (outings.travelling || (plan.at < Time.date.timeStamp + remaining * 60 && plan.at + 1800 > Time.date.timeStamp))) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && Time.hour >= 17 && Time.hour < 21 && ['Robin', 'Sydney', 'Kylar', 'Avery', 'Leighton'].includes(name)) return false;
    const npc = C.npc[name];
    switch (name) {
      case 'Robin':
        return (
          ['orphanage', 'sleep', 'deadwood_reblooms_home'].includes(maplebirch.npc.Schedule.get('Robin').location) && npc.love >= 40 && npc.trauma < 50 && !(Time.month === 10 && Time.monthDay === 31)
        );
      case 'Kylar':
        return Time.hour >= 18 && !Time.schoolTime && npc.love >= 40 && npc.rage < 60;
      case 'Whitney':
        return npc.love >= 20 && !Time.schoolTime;
      case 'Sydney': {
        // 晚祷在 21:00，邀请时按整场时长判断，布置后再次核对剩余时间。
        if (Time.hour < 18 || Time.hour * 60 + Time.minute + remaining >= 21 * 60 || ![2, 3, 4, 5].includes(Time.weekDay) || npc.love < 60) return false;
        if (Time.hour >= 20 || V.adultshophelped === 1 || V.sydneySeen === undefined) return true;
        const corruption = npc.corruption;
        return !(
          V.adultshopunlocked &&
          ((corruption > 10 && Time.weekDay === 4) ||
            (corruption > 20 && Time.weekDay === 5) ||
            (V.sydney?.rank === 'initiate' && ((corruption > 30 && Time.weekDay === 3) || (corruption > 40 && Time.weekDay === 2))))
        );
      }
      case 'Avery':
        if (
          npc.rage >= 60 ||
          (V.avery_valentines?.invite && !V.avery_valentines.done) ||
          (V.averydate === 1 && Time.weekDay === 7) ||
          (V.Finance.company.avery.date_state === 'scheduled' && V.Finance.company.avery.date_day === Math.floor(Time.days))
        )
          return false;
        if (Time.weekDay === 1) return !['waiting', 'started'].includes(V.avery_mansion?.party_state) && Time.hour >= 18;
        if (Time.weekDay === 7) return Time.hour >= 18;
        return Time.hour >= 21;
      case 'Remy':
        if (V.Romance?.remy?.romance) return npc.love >= 40;
        return V.Finance.real_estate.banquet.formal && !!this.finance.company.ascension.pulse && (!remaining || (Time.hour >= 18 && Time.hour <= 20));
      default:
        return V.Finance.real_estate.banquet.formal && (!remaining || (Time.hour >= 18 && Time.hour <= 20));
    }
  }
}
