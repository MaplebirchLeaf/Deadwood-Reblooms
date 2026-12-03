import type Finance from '../../../Finance';
import type RealEstate from '../RealEstate';

const names = ['Robin', 'Kylar', 'Whitney', 'Sydney', 'Avery', 'Remy', 'Harper', 'Leighton', 'Quinn'] as const;
export type Guest = (typeof names)[number];

export default class Guests {
  public constructor(
    private readonly core: typeof maplebirch,
    private readonly finance: Finance,
    private readonly estate: RealEstate
  ) {}

  private get state() {
    return this.estate.state.banquet;
  }

  public get capacity(): number {
    return this.estate.current?.id === 'cliff' ? 3 : 5;
  }

  public get list(): Guest[] {
    return names.filter(name => this.known(name));
  }

  public invite(name: Guest): boolean {
    if (!this.estate.banquet.valid || this.state.stage !== 'plan' || !this.known(name)) return false;
    const selected = this.state.invited;
    if (selected.includes(name)) {
      this.state.invited = selected.filter(guest => guest !== name);
      return true;
    }
    if (selected.length >= this.capacity || this.estate.residents.refusal([...selected, name])) return false;
    selected.push(name);
    return true;
  }

  public get seated(): Guest[] {
    return this.state.arrived.filter(name => !this.state.left.includes(name));
  }

  /** 已经离席的宾客当天不会重新入席，读档沿用这份名单。 */
  public check(): Guest[] {
    if (!['reception', 'dinner', 'farewell'].includes(this.state.stage) || V.replayScene || V.statFreeze || V.frozenValues) return [];
    const departed = this.seated.filter(name => !this.willing(name));
    this.state.left.push(...departed);
    return departed;
  }

  private known(name: Guest): boolean {
    const id = this.estate.current?.id;
    if (id && this.estate.residents.town(id).some(resident => resident.id === name)) return true;
    const company = this.finance.company;
    const business = !!company.state.name && (company.partner || company.shareholders.director || company.shareholders.controller);
    switch (name) {
      case 'Avery':
        return ((V.averydateattended === 1 || (V.dateCount?.Avery ?? 0) > 0) && window.isLoveInterest('Avery')) || (business && company.avery.state.talk_day >= 0);
      case 'Remy':
        return !!V.remySeen?.includes('riding_school') && V.Romance?.remy?.romance === true;
      case 'Harper':
        return !!V.harperSeen?.includes('party') && (business || company.ascension.active);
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
    if (name === 'Remy')
      return (
        !V.Romance?.remy?.ended &&
        V.Romance?.remy?.romance === true &&
        !(V.pregnancies ?? []).some(
          (record: { carrier: string; deliveredDate: number | null; waterBreaking?: boolean }) => record.carrier === 'Remy' && record.deliveredDate === null && record.waterBreaking
        )
      );
    if (name === 'Robin' || name === 'Sydney') return this.estate.residents.available(name);
    if (name === 'Leighton') return V.pillory?.tenant?.special?.name !== 'Leighton';
    return true;
  }

  public willing(name: Guest, remaining = 0): boolean {
    if (!this.known(name) || !this.present(name)) return false;
    const outings = this.estate.outings;
    if (outings.riding(name)) return false;
    if (outings.live && outings.plan?.name === name && (outings.travelling || (outings.plan.at < Time.date.timeStamp + remaining * 60 && outings.plan.at + 1800 > Time.date.timeStamp))) return false;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && Time.hour >= 17 && Time.hour < 21 && ['Robin', 'Sydney', 'Kylar', 'Avery', 'Leighton'].includes(name)) return false;
    const npc = C.npc[name];
    switch (name) {
      case 'Robin':
        return ['orphanage', 'sleep', 'deadwood_home'].includes(window.getRobinLocation() ?? '') && npc.love >= 40 && npc.trauma < 50 && !(Time.month === 10 && Time.monthDay === 31);
      case 'Kylar':
        return Time.hour >= 18 && !Time.schoolTime && npc.love >= 40 && npc.rage < 60;
      case 'Whitney':
        return npc.love >= 20 && !Time.schoolTime;
      case 'Sydney': {
        // 晚祷在 21:00，邀请时按整场时长判断，布置后再次核对剩余时间。
        if (Time.hour < 18 || Time.hour * 60 + Time.minute + remaining >= 21 * 60 || ![2, 3, 4, 5].includes(Time.weekDay) || npc.love < 60) return false;
        const sydney = this.core.get('Romance')?.sydney;
        if (sydney?.visitChange.held || sydney?.templeStay) return false;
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
          (this.finance.company.avery.state.date_state === 'scheduled' && this.finance.company.avery.state.date_day === Math.floor(Time.days))
        )
          return false;
        if (Time.weekDay === 1) return !['waiting', 'started'].includes(V.avery_mansion?.party_state) && Time.hour >= 18;
        if (Time.weekDay === 7) return Time.hour >= 18;
        return Time.hour >= 21;
      case 'Remy':
        return npc.love >= 40 && !this.core.get('Romance')?.remy.inLabour;
      default:
        return this.state.formal && (!remaining || (Time.hour >= 18 && Time.hour <= 20));
    }
  }
}
