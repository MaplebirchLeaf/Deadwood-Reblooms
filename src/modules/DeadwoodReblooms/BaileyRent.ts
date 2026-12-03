export default class BaileyRent {
  public init(core: typeof maplebirch): void {
    for (const name of ['rentnopay', 'temple_bailey_options']) {
      core.tool.wrap(
        name,
        next => {
          const before = V.baileyRefusedToPayTotalStat;
          const result = next();
          if (V.baileyRefusedToPayTotalStat > before) this.miss();
          return result;
        },
        'storyinit'
      );
    }
    core.tool.wrap(
      'rentpay',
      next => {
        const stage = V.rentStage;
        const result = next();
        if (V.rentStage > stage) V.DeadwoodReblooms.bailey_rent_debt = 0;
        return result;
      },
      'storyinit'
    );

    // 这三段剧情直接记拒付金额，没有调用 rentnopay。
    const refused = { srcmatch: /<<set \$baileyRefusedToPayTotalStat \+=[^>]+>>/, applyafter: '<<run maplebirch.get("DeadwoodReblooms").rent.miss()>>', expected: 1 };
    core.tool.inject({
      locationPassage: { 'Rent Refuse Robin': [refused], 'Temple Bailey Refuse': [refused], 'Farm Cottage Bailey Refuse 2': [refused] }
    });
  }

  public miss(): void {
    if (!V.options.maplebirch?.baileyRent) return;
    const debt = V.DeadwoodReblooms.bailey_rent_debt;
    const weekly = Math.max(0, V.rentMoney - debt);
    V.DeadwoodReblooms.bailey_rent_debt += weekly + (V.babyRent || 0);
    V.rentMoney = weekly + V.DeadwoodReblooms.bailey_rent_debt;
  }

  public credit(items: { value?: number }[] = []): void {
    const debt = V.DeadwoodReblooms.bailey_rent_debt;
    if (!debt) return;
    const value = items.reduce((total, item) => total + Math.max(0, item.value ?? 0), 0);
    const credit = Math.min(debt, value);
    V.DeadwoodReblooms.bailey_rent_debt -= credit;
    V.rentMoney = Math.max(V.rentMoney, debt) - credit;
  }
}
