export default class BaileyRent {
  public preInit(core: typeof maplebirch): void {
    // 罗宾可以在欠租前提出代付。只在原版确实记了拒付金额后计入下周。
    for (const name of ['rentnopay', 'temple_bailey_options']) {
      core.tool.macro.wrap(name, next => {
        const before = V.bailey.rent.unpaidRentMoneyLifetime;
        const result = next();
        if (V.bailey.rent.unpaidRentMoneyLifetime > before) this.miss();
        return result;
      });
    }
    // 这三处直接记账，不经过 rentnopay。临产中断时原版不记欠款。
    core.dynamic.State.add('append', 'deadwood-reblooms-rent-refusal', {
      extra: { passage: ['Rent Refuse Robin', 'Temple Bailey Refuse', 'Farm Cottage Bailey Refuse 2'] },
      action: () => {
        const before = core.SugarCube.State.current!.variables.bailey as typeof V.bailey;
        if (V.bailey.rent.unpaidRentMoneyLifetime > before.rent.unpaidRentMoneyLifetime) this.miss();
      }
    });
    core.tool.macro.after('rentpay', () => {
      V.LifeSimulation.bailey_rent_debt = 0;
    });
  }

  public miss(): void {
    if (!V.options.maplebirch.LifeSimulation.baileyRent) return;
    const debt = V.LifeSimulation.bailey_rent_debt;
    const weekly = Math.max(0, V.bailey.rent.amount - debt);
    V.LifeSimulation.bailey_rent_debt += weekly + (V.bailey.rent.extraForChildren || 0);
    V.bailey.rent.amount = weekly + V.LifeSimulation.bailey_rent_debt;
  }

  public credit(items: { value?: number }[] = []): void {
    const debt = V.LifeSimulation.bailey_rent_debt;
    if (!debt) return;
    const value = items.reduce((total, item) => total + Math.max(0, item.value ?? 0), 0);
    const credit = Math.min(debt, value);
    V.LifeSimulation.bailey_rent_debt -= credit;
    V.bailey.rent.amount = Math.max(V.bailey.rent.amount, debt) - credit;
  }
}
