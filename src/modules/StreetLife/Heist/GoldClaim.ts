import type Heist from '../Heist';

type Slip = 'cashier' | 'dealer';
type Split = 'staff' | 'share' | 'kept';
export type GoldFinale =
  | { stage: 'claims'; slips: Slip[] }
  | { stage: 'purse'; amount: number }
  | { stage: 'closed'; outcome: 'kept'; owed: number }
  | { stage: 'closed'; outcome: 'staff' | 'share' | 'repaid' };

export default class GoldClaim {
  public readonly place = 60000;
  public readonly pot = 300000;

  public constructor(private readonly heist: Heist) {}

  public get finale() {
    return this.heist.state.gold_finale;
  }

  private get casino() {
    return maplebirch.get('LifeSimulation')?.casino;
  }

  public get open(): boolean {
    const casino = this.casino;
    const state = this.heist.state;
    return !!casino?.available && this.heist.casinoJob && ['paid', 'returned'].includes(state.casino) && casino.night > state.casino_night;
  }

  public get late(): boolean {
    return !!this.casino?.available && (Time.hour >= 22 || Time.hour < 4);
  }

  public takeCase(keep: boolean): boolean {
    const casino = this.casino;
    const state = this.heist.state;
    if (!casino || !this.late || !this.heist.casinoJob || state.casino !== 'agreed' || V.passage !== 'Deadwood Reblooms Casino Prize Case') return false;
    // 禁入当夜会立即改变伦恩的在场判断，先记下递盒这一刻。
    state.casino_witness = casino.wrenPresent;
    state.casino_night = casino.night;
    state.casino = keep ? 'carrying' : 'returned';
    return true;
  }

  public takeTicket(): void {
    if (!this.open || this.finale || V.passage !== 'Deadwood Reblooms Gold Draw') return;
    this.heist.state.gold_finale = { stage: 'claims', slips: [] };
  }

  public sign(slip: Slip): void {
    const finale = this.finale;
    const venue = slip === 'cashier' ? 'Deadwood Reblooms Casino Cashier' : 'Deadwood Reblooms Casino Lounge';
    if (!this.open || V.passage !== venue || (slip === 'dealer' && !this.late)) return;
    if (finale?.stage === 'claims' && !finale.slips.includes(slip)) finale.slips.push(slip);
  }

  public collect(): void {
    const finale = this.finale;
    if (!this.open || !this.late || V.passage !== 'Deadwood Reblooms Gold Final Table' || !finale) return;
    if (finale.stage === 'claims' && finale.slips.length) this.heist.state.gold_finale = { stage: 'purse', amount: finale.slips.length === 2 ? this.pot : this.place };
  }

  public split(outcome: Split): number | null {
    const finale = this.finale;
    if (!this.open || !this.late || V.passage !== 'Deadwood Reblooms Gold Final Table' || finale?.stage !== 'purse') return null;
    this.heist.state.gold_finale = outcome === 'kept' ? { stage: 'closed', outcome, owed: finale.amount - finale.amount / 6 } : { stage: 'closed', outcome };
    return finale.amount;
  }

  public repay(): number | null {
    const finale = this.finale;
    if (!this.open || V.passage !== 'Deadwood Reblooms Gold Crew' || finale?.stage !== 'closed' || finale.outcome !== 'kept' || V.money < finale.owed) return null;
    this.heist.state.gold_finale = { stage: 'closed', outcome: 'repaid' };
    return finale.owed;
  }
}
