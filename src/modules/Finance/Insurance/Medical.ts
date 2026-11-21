import type Finance from '../../Finance';

const source = 'hospitalParasiteRemoval';
const fee = 25000;

export default class Medical {
  public constructor(private readonly finance: Finance) {}

  public canAfford = (amount: number): boolean => this.finance.canPay(amount, source);

  public get hasCondition(): boolean {
    // 对齐 Hospital Parasite 的自费治疗分支。耳部与束缚装置上的情况走原版各自的路线。
    const parasite = V.parasite;
    if (!parasite) return false;
    return (
      ['clit', 'penis', 'nipples', 'tummy', 'bottom'].some(part => ['urchin', 'slime'].includes(parasite[part]?.name)) || ['breasts', 'penis', 'clit'].some(part => parasite[part]?.name === 'parasite')
    );
  }

  public observe(previous: boolean): void {
    if (!V.Finance || V.replayScene || V.statFreeze || V.frozenValues) return;
    if (!this.hasCondition) this.finance.state.medical_onset = null;
    else if (!previous) this.finance.state.medical_onset = Math.floor(Time.days);
  }

  private get quote() {
    const aid = this.finance.donations.aid.fee;
    const day = this.hasCondition ? this.finance.state.medical_onset : null;
    const insured = day === null ? fee : this.finance.insurance.medicalCost(fee, day);
    return { amount: Math.min(aid, insured), day: insured < aid ? day : null };
  }

  public get fee(): number {
    return this.quote.amount;
  }

  public pay(): boolean {
    const { amount, day } = this.quote;
    if (T.deadwood_medical_paid || V.replayScene || V.statFreeze || V.frozenValues || !this.canAfford(amount)) return false;
    const spent = V.moneyStats[source]?.spentCount ?? 0;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-amount} '${source}'>>`);
    if ((V.moneyStats[source]?.spentCount ?? 0) <= spent) return false;
    T.deadwood_medical_paid = true;
    if (day !== null) this.finance.insurance.settleMedical(fee, day);
    return true;
  }
}
