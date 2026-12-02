import templates from '../modules/StateTemplates';

type Data = Record<string, any>;

/** 2.5.8 以前的个人储备以英镑计，店铺垫款以便士计。 */
export default class Robin {
  public static upgrade(v: Data): void {
    const robin = v.RobinExpansion;
    if (!robin || typeof robin !== 'object') return;
    const old = robin.investment;
    if (!old || typeof old !== 'object' || !Object.hasOwn(old, 'invested_total')) return;

    // 部分旧档已结转过垫款，已有的合伙账始终优先。
    if (!old.migrated && !old.loans) {
      const ledger = structuredClone(templates.Romance.robin.investment);
      ledger.agreed = !!robin.shop;
      ledger.contributed = old.invested_total ?? 0;
      ledger.returned = old.returned_total ?? 0;
      ledger.dividends = old.dividends_total ?? 0;
      ledger.loans.pc = Math.max(0, ledger.contributed - ledger.returned);
      if (robin.shop) {
        const rentFree = robin.bailey_defeated || v.Finance?.orphanage?.robin_bought_out;
        const due = rentFree ? 0 : Math.ceil(Math.max(0, Number(v.rentMoney ?? v.rentmoney) || 0) / (v.robinpaid === 1 && !robin.self_rent ? 200 : 100));
        const reserve = Math.max(0, robin.reserve || 0);
        robin.reserve = Math.min(reserve, Math.max(0, due - Math.max(0, v.robinmoney || 0)));
        ledger.treasury = Math.round((reserve - robin.reserve) * 100);
        ledger.loans.partner = ledger.treasury;
        if (Number.isFinite(v.timeStamp)) ledger.next_settlement = Math.floor(v.timeStamp / 86400) + 7;
      }
      robin.investment = ledger;
    } else {
      for (const key of ['migrated', 'invested_total', 'returned_total', 'dividends_total', 'valuation', 'share', 'exit_day', 'last_day']) delete old[key];
    }
  }
}
