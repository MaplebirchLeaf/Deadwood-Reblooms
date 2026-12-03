interface BaileyRentSnapshot {
  refusedTotal: number;
  rentStage?: number;
  confiscation: { value: number; day: number } | null;
}

export default class BaileyRent {
  private previous?: BaileyRentSnapshot;

  public constructor(private readonly core: typeof maplebirch) {}

  private get snapshot(): BaileyRentSnapshot {
    const refusedTotal = Number(V.baileyRefusedToPayTotalStat);
    const hold = V.bailey_confiscation;
    const confiscation =
      hold && Array.isArray(hold.items) && Number.isFinite(Number(hold.day))
        ? {
            value: hold.items.reduce((total: number, item: { value?: unknown }) => total + Math.max(0, Number(item.value) || 0), 0),
            day: Number(hold.day)
          }
        : null;
    return {
      refusedTotal: Number.isFinite(refusedTotal) ? refusedTotal : 0,
      rentStage: V.rentStage,
      confiscation
    };
  }

  private readonly sync = (): void => {
    const current = this.snapshot;
    const previous = this.previous;
    this.previous = current;
    if (!previous || !V.DeadwoodReblooms) return;
    if (previous.rentStage !== undefined && current.rentStage !== undefined && current.rentStage > previous.rentStage) V.DeadwoodReblooms.bailey_rent_debt = 0;
    else if (current.refusedTotal > previous.refusedTotal && V.options?.maplebirch?.baileyRent === true) this.update();
    if (previous.confiscation && !current.confiscation && V.bailey_confiscation_lost === 1 && Time.days >= previous.confiscation.day + 8) this.update(previous.confiscation.value);
  };

  private update(confiscatedValue?: number): void {
    if (!Number.isFinite(V.rentMoney) || (confiscatedValue !== undefined && !Number.isFinite(confiscatedValue))) return;
    const state = V.DeadwoodReblooms;
    const debt = Math.max(0, Math.floor(state.bailey_rent_debt));
    const baseRent = Math.max(0, Math.floor(V.rentMoney) - debt);
    if (confiscatedValue === undefined) {
      const childRent = Number.isFinite(V.babyRent) ? Math.max(0, Math.floor(V.babyRent)) : 0;
      state.bailey_rent_debt = debt + baseRent + childRent;
    } else {
      state.bailey_rent_debt = Math.max(0, debt - Math.max(0, Math.floor(confiscatedValue)));
    }
    V.rentMoney = baseRent + state.bailey_rent_debt;
  }

  public preInit(): void {
    // 读档和回退都会从段落入口重演；欠租随原版拒付段落结算。
    $(document).on(':historyupdate.deadwood-reblooms-bailey-rent', () => (this.previous = this.snapshot));
    this.core.on(':passageinit', this.sync, 'Deadwood Reblooms Bailey Rent');
    this.core.on(':passagerender', this.sync, 'Deadwood Reblooms Bailey Rent');
    this.core.dynamic.regTimeEvent('onBefore', 'DeadwoodRebloomsBaileyRentBefore', {
      action: this.sync
    });
    this.core.dynamic.regTimeEvent('onAfter', 'DeadwoodRebloomsBaileyRentAfter', {
      action: this.sync
    });
  }
}
