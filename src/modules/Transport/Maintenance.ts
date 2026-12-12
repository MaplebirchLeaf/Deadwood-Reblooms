import type Transport from '../Transport';

export default class Maintenance {
  public constructor(private readonly transport: Transport) {}

  public settle(day = Math.floor(Time.days)): void {
    if (V.replayScene || V.statFreeze) return;
    const finance = this.transport.core.get('Finance');
    for (const vehicle of this.transport.state.vehicles) {
      const model = this.transport.catalog.model(vehicle.model);
      if (!model) continue;
      vehicle.upkeep_day ??= day;
      const weeks = Math.max(0, Math.floor((day - vehicle.upkeep_day) / 7));
      if (!weeks) continue;
      vehicle.upkeep_day += weeks * 7;
      vehicle.arrears = (vehicle.arrears ?? 0) + weeks * model.weekly_upkeep;
      if (finance?.state.bank.opened) vehicle.arrears -= finance.collectBankPennies(vehicle.arrears, day);
    }
  }

  public pay(method: 'cash' | 'bank' = 'bank'): boolean {
    const vehicle = this.transport.vehicle;
    const finance = this.transport.core.get('Finance');
    if (
      !['Deadwood Reblooms Transport Menu', 'Deadwood Reblooms Transport Sell'].includes(this.transport.core.passage.title) ||
      (this.transport.core.passage.title === 'Deadwood Reblooms Transport Sell' && !this.transport.shop.dealerOpen) ||
      !this.transport.ready ||
      !vehicle ||
      !this.transport.nearby.includes(vehicle) ||
      (vehicle.arrears ?? 0) <= 0
    )
      return false;
    const amount = vehicle.arrears!;
    if (method === 'cash') {
      if (V.money < amount) return false;
      V.money -= amount;
    } else if (method === 'bank' && finance?.state.bank.opened && finance.availableBank >= amount) finance.state.bank.balance -= amount;
    else return false;
    vehicle.arrears = 0;
    return true;
  }
}
