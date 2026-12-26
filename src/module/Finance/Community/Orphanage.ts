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

  public get boughtOut(): boolean {
    return this.pcFree && this.robinFree;
  }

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
    const robinDebt = Math.max(0, V.robin.rent.missedPayments ?? 0) * 40000;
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
      C.npc.Robin.init === 1 && V.robin.punishment.current === 'none' && V.robin.hurt.daysLeft === 0 && maplebirch.npc.Schedule.get('Robin').location === 'orphanage' && !V.replayScene && !V.statFreeze
    );
  }

  public buyout(choice: Buyout): boolean {
    const offer = this.offers.find(offer => offer.id === choice);
    if (!offer?.payable) return false;
    const total = offer.total;
    const cash = Math.clamp(V.money, 0, total);
    const bank = total - cash;
    if (bank > 0 && this.finance.payFromBankPennies(bank) !== 'ok') return false;
    V.money -= cash;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-total} 'baileyRent' \`{recordOnly: true}\`>>`);
    V.bailey.rent.amount = this.weeklyRent + (choice === 'robin' ? this.arrears : 0);
    if (choice !== 'robin') {
      V.Finance.orphanage.pc_bought_out = true;
      if (V.LifeSimulation) V.LifeSimulation.bailey_rent_debt = 0;
      V.bailey.rent.daysUntilDue = Math.max(7, V.bailey.rent.daysUntilDue);
      V.bailey.rent.safehouseRefusals = 0;
      V.bailey.rent.unpaidRentMoney = 0;
      V.bailey.rent.timesPcRefusedBaileyAtFarm = 0;
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<thuganger -5>>');
      if (V.bailey.rent.confiscation) this.finance.core.SugarCube.Wikifier.wikifyEval('<<run baileyConfiscationRestore()>>');
    }
    if (choice !== 'pc') {
      V.Finance.orphanage.robin_bought_out = true;
      V.robin.rent.missedPayments = 0;
      V.robin.rent.willRevealDebtToPcTonight = V.robin.rent.pcThinksOfPayingBaileyForRobin = false;
    }
    // 单人买断后，剩余的一份分别结算，不再由原版“两人一起交租”标记倍增。
    V.robin.rent.pcPaysForRobin = this.boughtOut;
    if (choice !== 'robin') earn(this.finance.core, 'Deadwood Reblooms Rent Free');
    if (choice !== 'pc') earn(this.finance.core, 'Deadwood Reblooms Robin Free');
    return true;
  }
}
