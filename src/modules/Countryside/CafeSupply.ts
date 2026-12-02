import type Countryside from '../Countryside';
import type { CafeOrder } from '../constants/countryside';

const cafe = 'Deadwood Reblooms Cafe Supply';
const orderDays = 7;

export default class CafeSupply {
  public readonly amount = 40;

  public constructor(private readonly countryside: Countryside) {}

  public get available(): boolean {
    return (
      V.location === 'cafe' &&
      Time.openingHours() &&
      V.exposed < 1 &&
      V.stress < V.stressmax &&
      V.combat !== 1 &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      !V.statFreeze &&
      !V.replayScene
    );
  }

  public get order(): CafeOrder | undefined {
    const order = V.Countryside?.cafe_order;
    if (order?.status === 'pending' && order.day <= Time.days && Time.days <= order.deadline) return order;
  }

  public get price(): number {
    const last = V.Countryside?.cafe_order;
    if (!this.available || !this.countryside.apiary.state?.hives.length || !['spring', 'summer'].includes(Time.season) || (last && Time.days <= last.deadline)) return 0;
    return (setup.foodstuff.honey?.shop?.sell_price ?? 0) * 4;
  }

  public accept(): void {
    const price = this.price;
    if (V.passage !== cafe || price <= 0) return;
    V.Countryside.cafe_order = {
      type: 'honey',
      amount: this.amount,
      price,
      day: Time.days,
      deadline: Time.days + orderDays - 1,
      status: 'pending'
    };
  }

  public deliver(): boolean {
    const order = this.order;
    if (V.passage !== cafe || !this.available || !order || !this.countryside.inventory.take(order)) return false;
    order.status = 'fulfilled';
    this.countryside.core.SugarCube.Wikifier.wikifyEval(`<<money ${order.price * order.amount} "cafe">>`);
    return true;
  }
}
