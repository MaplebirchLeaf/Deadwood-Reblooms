import Invitations from '@/module/DeadwoodReblooms/Invitations';
import { donations as rules } from '../Rules';
import Debug from '../../DeadwoodReblooms/Debug';
import type Finance from '../../Finance';
import DonationAid, { type AidFund, type AidState } from './Aid';
import SchoolDonations, { type SchoolDonationState } from './School';

export type Fund = 'orphanage' | 'hospital' | 'school' | 'temple';

const { projects, reputation } = rules;
const funds = Object.keys(projects) as Fund[];

export interface DonationsState {
  total: Record<Fund, number>;
  named: Record<Fund, number>;
  receipts: { fund: Fund; amount: number; anonymous: boolean; day: number }[];
  school: SchoolDonationState;
  aid: Record<AidFund, AidState>;
}

export default class Donations {
  public readonly rules = rules;
  public readonly school = new SchoolDonations(this);
  public readonly aid = new DonationAid(this);

  public constructor(public readonly finance: Finance) {}

  public get week(): number {
    return Math.floor((new DateTime(Time.year, Time.month, Time.monthDay).timeStamp / 86400 - Time.weekDay + 1) / 7);
  }

  public get available(): boolean {
    return (
      Time.hour >= rules.desk.opens &&
      Time.hour < rules.desk.closes &&
      !Time.isWeekEnd() &&
      V.combat !== 1 &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.possessed &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      (V.location !== 'townhall' || this.finance.politics.civicOpen)
    );
  }

  public get onSite(): boolean {
    return this.testing || (!V.combat && !V.possessed && !V.nextPassage && !V.nextPassageCheck && !V.replayScene && !V.statFreeze && !V.frozenValues);
  }

  public get canEncounter(): boolean {
    if (!this.onSite || V.exposed > 0 || V.stress >= V.stressmax || V.arousal >= V.arousalmax || this.finance.core.SugarCube.State.peek(1)?.title === V.passage) return false;
    switch (V.passage) {
      case 'Science Lesson':
        return this.pending('school');
      case 'School Library':
        return (
          !!V.Finance.donations.school.classroom &&
          !V.Finance.donations.school.classroom_note &&
          T.sydney_location === 'library' &&
          Invitations.available('Sydney') &&
          V.sydneySeen?.includes('library')
        );
      case 'Hospital Foyer':
        return this.aid.canMonitor;
      case 'Orphanage':
        return this.pending('orphanage') && !window.pcAreArmsBound('both');
      default:
        return false;
    }
  }

  public get testing(): boolean {
    return Debug.testing('Donations');
  }

  public delivery(fund: Fund) {
    return fund === 'school' ? V.Finance.donations.school : V.Finance.donations.aid[fund];
  }

  public eligible(fund: Fund): boolean {
    return V.Finance.donations.named[fund] >= rules.named_minimum;
  }

  public due(fund: Fund): number | null {
    const { ordered_at } = this.delivery(fund);
    return ordered_at === null ? null : ordered_at + projects[fund].days * TimeConstants.secondsPerDay;
  }

  public ready(fund: Fund): boolean {
    const due = this.due(fund);
    return due !== null && Time.date.timeStamp >= due;
  }

  public sponsor(fund: Fund): boolean {
    return this.ready(fund) && this.eligible(fund);
  }

  public get projects() {
    return funds.map(id => {
      const name = `deadwood-reblooms:donations:${id}`;
      const donated = V.Finance.donations.total[id];
      return { id, name, project: `${name}:project`, ...projects[id], donated, funded: donated >= projects[id].goal };
    });
  }

  public pending(fund: Fund): boolean {
    return this.ready(fund) && !this.delivery(fund).followed;
  }

  public follow(fund: Fund): boolean {
    if (!this.pending(fund) || (!this.testing && (V.replayScene || V.statFreeze || V.frozenValues))) return false;
    this.delivery(fund).followed = true;
    if (this.eligible(fund) && !this.testing) {
      this.finance.recognition.award('good', `donation-${fund}-help`, reputation.help, 0);
      this.finance.recognition.award('social', `donation-${fund}-followed`, reputation.followed, 0);
    }
    return true;
  }

  public customer(name: string): string {
    return this.finance.core.t(funds.includes(name as Fund) ? `deadwood-reblooms:donations:${name}` : `deadwood-reblooms:finance:security:${name}`);
  }

  public get customers(): Fund[] {
    return funds.filter(fund => this.eligible(fund) && this.delivery(fund).followed);
  }

  public donate(fund: Fund, pounds: number, anonymous: boolean): boolean {
    const { donations } = V.Finance;
    const amount = Math.round(pounds * 100);
    if (!this.available || !funds.includes(fund) || !Number.isSafeInteger(amount) || amount <= 0 || typeof anonymous !== 'boolean') return false;
    const before = donations.total[fund];
    if (!Number.isSafeInteger(before + amount) || !this.pay(amount)) return false;
    const { goal } = projects[fund];
    donations.total[fund] += amount;
    if (before < goal && donations.total[fund] >= goal) {
      this.delivery(fund).ordered_at = Time.date.timeStamp;
      if (anonymous && !donations.named[fund]) this.finance.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Anonymous');
      if ((fund === 'hospital' || fund === 'orphanage') && donations.total.hospital >= projects.hospital.goal && donations.total.orphanage >= projects.orphanage.goal)
        this.finance.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Deep Pockets');
    }
    if (!anonymous) {
      const tiers = (paid: number) => Math.floor(Math.min(paid, goal) / reputation.step);
      const previous = tiers(donations.named[fund]);
      donations.named[fund] += amount;
      const earned = tiers(donations.named[fund]) - previous;
      if (earned) this.finance.recognition.award('good', `donation-${fund}-named`, earned * reputation.points, 0);
    }
    donations.receipts.push({ fund, amount, anonymous, day: Math.floor(Time.days) });
    donations.receipts = donations.receipts.slice(-4);
    return true;
  }

  private pay(amount: number): boolean {
    const cash = Math.min(V.money, amount);
    const bank = amount - cash;
    if (bank > 0 && this.finance.payFromBankPennies(bank) !== 'ok') return false;
    V.money -= cash;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-amount} 'donation' \`{recordOnly: true}\`>>`);
    return true;
  }
}
