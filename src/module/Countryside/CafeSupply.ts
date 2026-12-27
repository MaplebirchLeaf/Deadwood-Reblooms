import type Countryside from '../Countryside';

export interface CafeOrder {
  type: 'honey';
  amount: number;
  price: number;
  day: number;
  deadline: number;
  status: 'pending' | 'fulfilled';
}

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
    const { apiary, inventory } = this.countryside;
    const hives = apiary.state?.hives;
    if (!this.available || !hives?.length || (last && Time.days <= last.deadline)) return 0;
    if (inventory.balance('honey').spare < this.amount) {
      const end = Time.startDate.addDays(Time.days + orderDays).timeStamp;
      if (!apiary.warm() || !hives.some(hive => hive.ripe_at < end)) return 0;
    }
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
