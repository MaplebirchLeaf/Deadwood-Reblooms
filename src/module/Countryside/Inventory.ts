import type { OrchardFruit } from './Orchard/Species';
import type { CafeOrder } from './CafeSupply';
import type { OrchardState } from './Orchard';

type SupplyOrder = NonNullable<OrchardState['order'] | OrchardState['farm_contract']> | CafeOrder;

export default class Inventory {
  public orders(type: string, day = Time.days): SupplyOrder[] {
    const orchard = V.Countryside?.orchard;
    const cafe = V.Countryside?.cafe_order;
    if (orchard?.order?.type !== type && orchard?.farm_contract?.type !== type && cafe?.type !== type) return [];
    // 同日到期的水果先留给罗宾。
    return [orchard && orchard.order_day <= day ? orchard.order : null, orchard && orchard.contract_day <= day ? orchard.farm_contract : null, cafe && cafe.day <= day ? cafe : null].filter(
      (order): order is SupplyOrder => order?.type === type && order.status === 'pending' && day <= order.deadline
    );
  }

  public balance(type: string, day = Time.days, orders = this.orders(type, day)) {
    const amount = V.foodstuff?.[type]?.amount ?? 0;
    const reserve = V.Countryside?.orchard?.reserve[type as OrchardFruit] ?? 0;
    const promised = orders.reduce((total, order) => total + order.amount, 0);
    return { amount, reserve, promised, spare: Math.max(0, amount - reserve - promised) };
  }

  /** 吃喝和烹饪可用自留库存，先扣除已承诺的交货量。 */
  public available(type: string): number {
    const amount = V.foodstuff?.[type]?.amount ?? 0;
    if (!amount) return 0;
    const orders = this.orders(type);
    return orders.length ? Math.max(0, amount - this.balance(type, Time.days, orders).promised) : amount;
  }

  public forOrder(order: SupplyOrder): number {
    const orders = this.orders(order.type).sort((a, b) => a.deadline - b.deadline);
    const index = orders.indexOf(order);
    if (index < 0) return 0;
    return this.balance(order.type, Time.days, orders.slice(0, index)).spare;
  }

  public take(order: SupplyOrder): boolean {
    if (this.forOrder(order) < order.amount) return false;
    V.foodstuff[order.type].amount -= order.amount;
    return true;
  }

  public ingredient(type: string): number {
    if (!T.ingredientsSupplied?.includes(type)) return this.available(type);
    return V.bus === 'loft_kitchen' ? (V.loftIngredients?.[type] ?? 0) : Infinity;
  }

  /** 复用原版替代项选择，同一食材被多个位置使用时合并核对。 */
  public recipe(key: string, batches: number): string[] | null {
    const ingredients = setup.foodstuff[key]?.recipe?.ingredients as string[] | undefined;
    if (!ingredients || !Number.isSafeInteger(batches) || batches < 1) return null;
    const used = ingredients.map(ingredient => window.ingredientUsed(ingredient, key));
    const required = new Map<string, number>();
    for (const ingredient of used) required.set(ingredient, (required.get(ingredient) ?? 0) + batches);
    for (const [ingredient, count] of required) if (!(count <= this.ingredient(ingredient))) return null;
    return used;
  }
}
