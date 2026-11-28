import type Orchard from '../Orchard';
import type { OrchardContract } from '../../constants/countryside';

/** 装车后，库存归发货单；签收前只能在实车旁卸回。 */
export default class Freight {
  public constructor(private readonly orchard: Orchard) {}

  public get contract(): OrchardContract | null {
    return V.Countryside?.orchard?.farm_contract ?? null;
  }

  public get cargo(): OrchardContract['freight'] {
    const freight = this.contract?.freight;
    return freight?.receipt ? undefined : freight;
  }

  private get transport() {
    return this.orchard.core.get('Transport');
  }

  private get vehicle() {
    return this.transport?.state.vehicles.find(vehicle => vehicle.id === this.cargo?.vehicle);
  }

  private get ready(): boolean {
    return !!this.transport?.ready && !V.frozenValues && !V.eventforced && !V.nextPassage && !V.nextPassageCheck && !window.isPregnancyEnding();
  }

  public get space(): number {
    return Math.ceil((this.contract?.amount ?? 0) / 5);
  }

  public get vehicles() {
    const transport = this.transport;
    const contract = this.contract;
    if (!transport || !this.ready || !this.orchard.canDeliver || contract?.status !== 'pending' || contract.freight || Time.days > contract.deadline) return [];
    const street = this.orchard.core.get('StreetLife');
    return transport.state.vehicles.filter(
      vehicle =>
        vehicle.point === 'farmland' &&
        vehicle.garage === null &&
        !vehicle.stolen &&
        vehicle.condition > 0 &&
        vehicle.fuel > 0 &&
        transport.taxi.state.shift?.vehicle !== vehicle.id &&
        street?.jobs.state.active?.vehicle !== vehicle.id &&
        street?.bounties.state.active?.vehicle !== vehicle.id &&
        transport.catalog.models.some(model => model.id === vehicle.model && model.kind !== 'bicycle' && model.cargo >= this.space && transport.state.school[model.kind].licensed)
    );
  }

  public canLoad(day: number, id: number): boolean {
    const contract = this.contract;
    return !!contract && this.orchard.state.contract_day === day && this.vehicles.some(vehicle => vehicle.id === id) && this.orchard.orderFruit(contract) >= contract.amount;
  }

  public load(day: number, id: number): boolean {
    if (!this.canLoad(day, id)) return false;
    const contract = this.contract!;
    V.foodstuff[contract.type].amount -= contract.amount;
    contract.freight = { vehicle: id, damaged: 0, insured_losses: {} };
    return true;
  }

  public canSign(minutes = 0): boolean {
    const contract = this.contract;
    if (!contract || !this.cargo || contract.status !== 'pending' || Time.days > contract.deadline || !this.ready) return false;
    if (Time.hour < 8 || Time.hour * 60 + Time.minute + minutes >= 17 * 60) return false;
    const vehicle = this.vehicle;
    return (
      ['Docks', 'Deadwood Reblooms Orchard Freight'].includes(this.orchard.core.passage.title) &&
      V.location === 'docks' &&
      !!vehicle &&
      !vehicle.stolen &&
      vehicle.garage === null &&
      vehicle.point === 'mer'
    );
  }

  public sign(day: number): boolean {
    if (!this.canSign() || this.orchard.state.contract_day !== day || this.orchard.core.passage.title !== 'Deadwood Reblooms Orchard Freight') return false;
    const contract = this.contract!;
    const cargo = this.cargo!;
    const delivered = contract.amount - cargo.damaged;
    const value = contract.price * delivered;
    const payment = value + Math.floor(value / 10);
    const refund = Math.floor((contract.bond * delivered) / contract.amount);
    const insurance = this.orchard.core.get('Finance')?.insurance;
    let payout = 0;
    for (const [incident, quantity] of Object.entries(cargo.insured_losses)) {
      const cover = insurance?.record('cargo', 'farm', quantity * contract.price, Number(incident));
      payout += insurance?.claim('cargo', 'farm', cover) ?? 0;
    }
    cargo.receipt = { signed_at: Time.date.timeStamp, payment, refund, payout };
    this.orchard.settleContract(contract, delivered, payment, refund, payout);
    return true;
  }

  public canUnload(day: number): boolean {
    const vehicle = this.vehicle;
    return (
      !!this.cargo &&
      this.orchard.state.contract_day === day &&
      this.ready &&
      this.orchard.core.passage.title === 'Deadwood Reblooms Transport Menu' &&
      !!vehicle &&
      vehicle === this.transport?.vehicle &&
      !vehicle.stolen &&
      vehicle.garage === null &&
      vehicle.point === this.transport?.point
    );
  }

  public unload(day: number): boolean {
    if (!this.canUnload(day)) return false;
    const contract = this.contract!;
    const amount = contract.amount - this.cargo!.damaged;
    delete contract.freight;
    if (amount > 0) this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<tending_give '${contract.type}' ${amount}>>`);
    return true;
  }

  public abandon(day: number): boolean {
    if (!this.cargo || !this.orchard.canDeliver || this.orchard.state.contract_day !== day) return false;
    const contract = this.contract!;
    contract.status = 'failed';
    delete contract.freight;
    return true;
  }

  public damage(vehicle: number, conditionLost: number, insured: boolean): void {
    const cargo = this.cargo;
    const contract = this.contract;
    const impact = Math.round(conditionLost * 100) / 100;
    if (!cargo || !contract || cargo.vehicle !== vehicle || !Number.isFinite(impact) || impact <= 0) return;
    // 擦碰损坏的水果随实际车损增加，普通行驶损耗不走这里。
    const quantity = Math.min(contract.amount - cargo.damaged, Math.ceil((contract.amount * impact) / 30));
    cargo.damaged += quantity;
    if (insured && quantity > 0 && contract.status === 'pending' && Time.days <= contract.deadline) {
      const day = Time.days;
      cargo.insured_losses[day] = (cargo.insured_losses[day] ?? 0) + quantity;
    }
  }
}
