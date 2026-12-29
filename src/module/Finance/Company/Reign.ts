import type Company from './Company';

export interface ReignState {
  guest: '' | 'volunteer' | 'debtor';
  alert: number;
  response: '' | 'hire' | 'mayor' | 'priest' | 'ignore';
  count: number;
  night: number;
}

export default class Reign {
  public constructor(private readonly company: Company) {}

  public get open(): boolean {
    return V.avery_fate === 'ascended' && V.Temple?.virgo !== 'sealed' && V.Finance.company.ascension.stage === 'recognized' && this.company.finance.eventAvailable;
  }

  private get night(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Number(Time.hour < 12);
  }

  public get tonight(): boolean {
    const { guest, night } = V.Finance.company.ascension.reign;
    return !!guest && this.open && Time.isBloodMoon() && Time.dayState === 'night' && night !== this.night;
  }

  public get watched(): boolean {
    const { guest, alert } = V.Finance.company.ascension.reign;
    return guest === 'debtor' || alert > 0;
  }

  public get hire(): boolean {
    return window.currentSkillValue('skulduggery') >= 600 && this.company.finance.spendingMoney >= this.company.terms.ascension.actor_fee;
  }

  public invite(guest: ReignState['guest']): boolean {
    const { reign } = V.Finance.company.ascension;
    if (!this.open || !this.company.open || !this.company.available || !V.Finance.company.office || !!reign.guest === !!guest) return false;
    reign.guest = guest;
    reign.response = '';
    return true;
  }

  public respond(choice: ReignState['response']): boolean {
    const { reign } = V.Finance.company.ascension;
    const { finance } = this.company;
    if (reign.response || !this.tonight || !this.watched) return false;
    if (choice === 'mayor' && !finance.politics.cover()) return false;
    if (choice === 'priest' && V.temple_rank !== 'priest') return false;
    if (choice === 'hire' && (!this.hire || !finance.payCashOrDebit(this.company.terms.ascension.actor_fee, 'hiredActor'))) return false;
    reign.response = choice;
    if (choice === 'ignore') reign.alert++;
    else if (reign.alert > 0) reign.alert--;
    return true;
  }

  public close(sacrifice: boolean): boolean {
    const { reign } = V.Finance.company.ascension;
    if (!this.tonight || (this.watched && !reign.response)) return false;
    if (sacrifice) {
      reign.count++;
      reign.alert += reign.guest === 'debtor' ? 2 : 1;
    }
    reign.guest = '';
    reign.response = '';
    reign.night = this.night;
    return true;
  }
}
