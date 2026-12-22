import type Finance from '../../Finance';

const source = 'hospitalParasiteRemoval';

export default class Medical {
  public constructor(private readonly finance: Finance) {}

  public canAfford = (amount: number): boolean => this.finance.payment.canPay(amount, source);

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
    if (!this.hasCondition) V.Finance.medical_onset = null;
    else if (!previous) V.Finance.medical_onset = Math.floor(Time.days);
  }

  private get quote() {
    const { fee, discount } = this.finance.donations.rules.treatment;
    const aid = this.finance.donations.sponsor('hospital') ? Math.round(fee * (1 - discount)) : fee;
    const day = this.hasCondition ? V.Finance.medical_onset : null;
    const bill = this.finance.insurance.quote('medical', 'player', fee, day);
    return bill.due < aid ? bill : { due: aid, settle: undefined };
  }

  public get fee(): number {
    return this.quote.due;
  }

  public pay(): boolean {
    const { due: amount, settle } = this.quote;
    if (T.deadwood_reblooms_medical_paid || V.replayScene || V.statFreeze || V.frozenValues || !this.canAfford(amount)) return false;
    const spent = V.moneyStats[source]?.spentCount ?? 0;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<money ${-amount} '${source}'>>`);
    if ((V.moneyStats[source]?.spentCount ?? 0) <= spent) return false;
    T.deadwood_reblooms_medical_paid = true;
    settle?.();
    return true;
  }
}
