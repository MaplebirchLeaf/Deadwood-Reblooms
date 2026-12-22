export default class BaileyRent {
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
