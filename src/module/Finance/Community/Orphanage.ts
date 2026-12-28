import Rent from '../../DeadwoodReblooms/Rent';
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

  public get blocksAdoption(): boolean {
    const state = V.Finance.orphanage;
    return !V.replayScene && !V.statFreeze && (state.avery_adoption_refused || Rent.pcFree);
  }

  private get robinDue(): boolean {
    return !Rent.robinFree && Memories.Robin.has('pcKnowsRobinPaysBailey');
  }

  public get prices(): { pc: number; robin: number } {
    return {
      pc: Math.max(terms.minimum_buyout, Math.ceil(Rent.weeklyRent * terms.rent_weeks)),
      robin: this.robinDue ? Math.max(terms.minimum_buyout, 40000 * terms.rent_weeks) : 0
    };
  }

  public get offers() {
    const quote = this.prices;
    const missed = Rent.admitted ? V.Romance.robin.asylum.saved_debt : V.robin.rent.missedPayments;
    const robinDebt = Math.max(0, missed ?? 0) * 40000;
    const funds = this.finance.spendingMoney;
    const { offer, agreed } = V.Finance.orphanage;
    const open = this.canNegotiate && (Time.hour < 9 || Time.minute <= 50);
    const ids: Buyout[] = Rent.pcFree ? [] : ['pc'];
    if (quote.robin) {
      ids.push('robin');
      if (!Rent.pcFree && agreed) ids.push('both');
    }
    return ids.map(id => {
      const price = id === 'both' ? quote.pc + quote.robin : quote[id];
      const arrears = (id === 'robin' ? 0 : Rent.arrears) + (id === 'pc' ? 0 : robinDebt);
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
    return V.bailey.rent.amount !== undefined && this.office && (!Rent.pcFree || this.robinDue);
  }

  public get canManageAdoption(): boolean {
    if (Rent.pcFree || !this.office) return false;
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
      !Rent.evicted &&
      !Rent.admitted &&
      C.npc.Robin.init === 1 &&
      V.robin.punishment.current === 'none' &&
      V.robin.hurt.daysLeft === 0 &&
      maplebirch.npc.Schedule.get('Robin').location === 'orphanage' &&
      !V.replayScene &&
      !V.statFreeze
    );
  }

  public buyout(choice: Buyout, total: number): boolean {
    const offer = this.offers.find(offer => offer.id === choice);
    if (!offer?.payable || offer.total !== total || !this.finance.payCashOrDebit(total, 'baileyRent')) return false;
    const state = V.Finance.orphanage;
    if (choice !== 'pc') state.robin_bought_out = true;
    if (choice !== 'robin') state.pc_bought_out = true;
    Rent.settle();
    if (choice !== 'robin') {
      this.finance.core.SugarCube.Wikifier.wikifyEval('<<thuganger -5>>');
      if (V.bailey.rent.confiscation) this.finance.core.SugarCube.Wikifier.wikifyEval('<<run baileyConfiscationRestore()>>');
    }
    if (state.pc_bought_out && state.robin_bought_out) earn(this.finance.core, 'Deadwood Reblooms Rent Free');
    return true;
  }
}
