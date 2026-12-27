import { earn } from '../Achievements';
import { orphanage as terms } from '@/module/Finance/Rules';
import type Finance from '../../Finance';

type Buyout = 'pc' | 'robin' | 'both';

export interface OrphanageState {
  offer: { pc: number; robin: number } | null;
  agreed: boolean;
  pc_bought_out: boolean;
  robin_bought_out: boolean;
  avery_adoption_refused: boolean;
}

export default class Orphanage {
  public constructor(private readonly finance: Finance) {}

  public get pcFree(): boolean {
    return V.Finance.orphanage.pc_bought_out || V.Romance?.robin?.bailey_defeated === true;
  }

  public get robinFree(): boolean {
    return V.Finance.orphanage.robin_bought_out || V.Romance?.robin?.bailey_defeated === true;
  }

  public get blocksAdoption(): boolean {
    const state = V.Finance.orphanage;
    return !V.replayScene && !V.statFreeze && (state.avery_adoption_refused || this.pcFree);
  }

  private get arrears(): number {
    return V.LifeSimulation?.bailey_rent_debt ?? 0;
  }

  private get weeklyRent(): number {
    return Math.max(0, V.bailey.rent.amount - this.arrears) / (V.robin.rent.pcPaysForRobin ? 2 : 1);
  }

  private get robinDue(): boolean {
    return !this.robinFree && Memories.Robin.has('pcKnowsRobinPaysBailey');
  }

  public get prices(): { pc: number; robin: number } {
    return {
      pc: Math.max(terms.minimum_buyout, Math.ceil(this.weeklyRent * terms.rent_weeks)),
      robin: this.robinDue ? Math.max(terms.minimum_buyout, 40000 * terms.rent_weeks) : 0
    };
  }

  public get offers() {
    const quote = this.prices;
    const asylum = V.Romance?.robin.asylum;
    const missed = asylum?.status === 'admitted' ? asylum.saved_debt : V.robin.rent.missedPayments;
    const robinDebt = Math.max(0, missed ?? 0) * 40000;
    const funds = this.finance.spendingMoney;
    const { offer, agreed } = V.Finance.orphanage;
    const open = this.canNegotiate && (Time.hour < 9 || Time.minute <= 50);
    const ids: Buyout[] = this.pcFree ? [] : ['pc'];
    if (quote.robin) {
      ids.push('robin');
      if (!this.pcFree && agreed) ids.push('both');
    }
    return ids.map(id => {
      const price = id === 'both' ? quote.pc + quote.robin : quote[id];
      const arrears = (id === 'robin' ? 0 : this.arrears) + (id === 'pc' ? 0 : robinDebt);
      const total = price + arrears;
      const consent = id === 'pc' || (agreed && offer?.robin === quote.robin && V.robin.punishment.current === 'none');
      return {
        id,
        arrears,
        total,
        payable: open && offer?.pc === quote.pc && consent && total <= funds
      };
    });
  }

  private get office(): boolean {
    return window.getBaileyLocation() === 'office' && !V.replayScene && !V.statFreeze && !V.frozenValues && !V.combat && !V.possessed;
  }

  public get canNegotiate(): boolean {
    return V.bailey.rent.amount !== undefined && this.office && (!this.pcFree || this.robinDue);
  }

  public get canManageAdoption(): boolean {
    if (this.pcFree || !this.office) return false;
    if (V.Finance.orphanage.avery_adoption_refused) return true;
    if (C.npc.Avery?.init !== 1 || C.npc.Avery.state !== 'active' || V.avery_fate !== undefined || V.avery_mansion !== undefined) {
      return false;
    }
    return V.auriga_artefact !== undefined || (Memories.Bailey.has('metAvery') && window.averyMansionScore!() > 0);
  }

  public get signature(): boolean {
    const { offer, agreed } = V.Finance.orphanage;
    return !!offer?.robin && !agreed && this.robinDue;
  }

  public get canTalkRobin(): boolean {
    return (
      !V.Romance?.robin.bailey_defeated &&
      V.Romance?.robin.asylum.status !== 'admitted' &&
      C.npc.Robin.init === 1 &&
      V.robin.punishment.current === 'none' &&
      V.robin.hurt.daysLeft === 0 &&
      maplebirch.npc.Schedule.get('Robin').location === 'orphanage' &&
      !V.replayScene &&
      !V.statFreeze
    );
  }

  // 原版合租只翻倍当周租金，已经记在玩家名下的欠款不平分。
  public separate(): void {
    if (!V.robin.rent.pcPaysForRobin) return;
    V.bailey.rent.amount = this.weeklyRent + this.arrears;
    V.robin.rent.pcPaysForRobin = false;
  }

  public settle(): void {
    this.separate();
    const { bailey, robin, Romance, LifeSimulation } = V;
    if (this.pcFree) {
      bailey.rent.amount = this.weeklyRent;
      if (LifeSimulation) LifeSimulation.bailey_rent_debt = 0;
      bailey.rent.daysUntilDue = 7;
      bailey.rent.safehouseRefusals = bailey.rent.unpaidRentMoney = 0;
      bailey.fights.pcWinsSinceLastPaid = 0;
      delete bailey.rent.timesPcRefusedBaileyAtFarm;
      delete bailey.rent.labourInterruption;
      delete bailey.rent.soldPcWhileAsleep;
    }
    if (this.robinFree) {
      robin.rent.missedPayments = 0;
      robin.rent.willRevealDebtToPcTonight = robin.rent.pcThinksOfPayingBaileyForRobin = false;
      if (Romance) Romance.robin.asylum.saved_debt = 0;
      V.Finance.orphanage.agreed = false;
    }
    if (this.pcFree && this.robinFree) V.Finance.orphanage.offer = null;
    if (Romance) Romance.robin.rebellion = false;
  }

  public buyout(choice: Buyout, total: number): boolean {
    const offer = this.offers.find(offer => offer.id === choice);
    if (!offer?.payable || offer.total !== total || !this.finance.payCashOrDebit(total, 'baileyRent')) return false;
    const state = V.Finance.orphanage;
    if (choice !== 'pc') state.robin_bought_out = true;
    if (choice !== 'robin') state.pc_bought_out = true;
    this.settle();
    if (choice !== 'robin') {
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<thuganger -5>>');
      if (V.bailey.rent.confiscation) this.finance.core.SugarCube.Wikifier.wikifyEval('<<run baileyConfiscationRestore()>>');
    }
    if (state.pc_bought_out && state.robin_bought_out) earn(this.finance.core, 'Deadwood Reblooms Rent Free');
    return true;
  }
}
