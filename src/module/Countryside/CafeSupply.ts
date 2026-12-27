import type Countryside from '../Countryside';

const pastries = ['jam_tarts', 'cheese_leek_tart', 'blackcurrant_muffins', 'cherry_clafoutis'] as const;
const cafe = 'Deadwood Reblooms Cafe Supply';
const orderDays = 7;

interface Offer {
  type: 'honey' | (typeof pastries)[number];
  amount: number;
  price: number;
}

export interface CafeOrder extends Offer {
  day: number;
  deadline: number;
  status: 'pending' | 'fulfilled';
}

export default class CafeSupply {
  public constructor(private readonly countryside: Countryside) {}

  public get available(): boolean {
    return (
      V.location === 'cafe' &&
      Time.openingHours() &&
      Time.openingHours(5) &&
      V.chef_state !== 8 &&
      !(V.chef_state === 7 && V.chef_rework <= 30) &&
      V.exposed < 1 &&
      V.stress < V.stressmax &&
      V.combat !== 1 &&
      !window.pcAreArmsBound('both') &&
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

  public get honey(): Offer {
    return { type: 'honey', amount: 40, price: setup.foodstuff.honey.shop!.sell_price! * 4 };
  }

  public get offers(): Offer[] {
    const last = V.Countryside.cafe_order;
    if (last && Time.days <= last.deadline) return [];
    const { apiary, inventory } = this.countryside;
    const offers: Offer[] = [];
    const hives = apiary.state?.hives;
    if (hives?.length) {
      const honey = this.honey;
      const end = Time.startDate.addDays(Time.days + orderDays).timeStamp;
      if (inventory.balance('honey').spare >= honey.amount || (apiary.warm() && hives.some(hive => hive.ripe_at < end))) offers.push(honey);
    }

    // 萨姆只收现成的整炉点心，柜台一次最多摆六份。
    if (V.oceanbreezejob === 1) {
      for (const type of pastries) {
        if (!V.foodstuff[type].knows_recipe) continue;
        const { recipe, shop } = setup.foodstuff[type];
        const batch = recipe!.servings!;
        const amount = Math.floor(Math.min(6, inventory.available(type)) / batch) * batch;
        if (amount) offers.push({ type, amount, price: shop!.sell_price! * 2 });
      }
    }
    return offers;
  }

  public accept(offer: Offer): void {
    if (V.passage !== cafe || !this.available) return;
    const item = this.offers.find(item => item.type === offer.type && item.amount === offer.amount && item.price === offer.price);
    if (!item) return;
    V.Countryside.cafe_order = { ...item, day: Time.days, deadline: Time.days + orderDays - 1, status: 'pending' };
    if (item.type !== 'honey') this.deliver();
  }

  public deliver(): void {
    const order = this.order;
    if (V.passage !== cafe || !this.available || !order || !this.countryside.inventory.take(order)) return;
    this.countryside.core.SugarCube.Wikifier.wikifyEval(`<<money ${order.price * order.amount} "cafe">><<pass 5>>`);
  }
}
