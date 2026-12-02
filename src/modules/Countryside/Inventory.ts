import type { OrchardFruit } from './Orchard/Species';
import type { SupplyOrder } from '../constants/countryside';

export default class Inventory {
  public orders(type: string, day = Time.days): SupplyOrder[] {
    const orchard = V.Countryside?.orchard;
    const cafe = V.Countryside?.cafe_order;
    // 货运订单已经装车。同日到期的水果先留给罗宾。
    return [
      orchard && orchard.order_day <= day ? orchard.order : null,
      orchard && orchard.contract_day <= day && !orchard.farm_contract?.freight ? orchard.farm_contract : null,
      cafe && cafe.day <= day ? cafe : null
    ].filter((order): order is SupplyOrder => order?.type === type && order.status === 'pending' && day <= order.deadline);
  }

  public balance(type: string, day = Time.days) {
    const amount = V.foodstuff?.[type]?.amount ?? 0;
    const reserve = V.Countryside?.orchard?.reserve[type as OrchardFruit] ?? 0;
    const promised = this.orders(type, day).reduce((total, order) => total + order.amount, 0);
    return { amount, reserve, promised, spare: Math.max(0, amount - reserve - promised) };
  }

  /** 吃喝和烹饪可用自留库存，先扣除已承诺的交货量。 */
  public available(type: string): number {
    const { amount, promised } = this.balance(type);
    return Math.max(0, amount - promised);
  }

  public forOrder(order: SupplyOrder): number {
    const orders = this.orders(order.type).sort((a, b) => a.deadline - b.deadline);
    const index = orders.indexOf(order);
    if (index < 0) return 0;
    const prior = orders.slice(0, index).reduce((total, earlier) => total + earlier.amount, 0);
    const { amount, reserve } = this.balance(order.type);
    return Math.max(0, amount - reserve - prior);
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
    const select = (window as typeof window & { ingredientUsed: (ingredient: string, recipe: string) => string }).ingredientUsed;
    const used = ingredients.map(ingredient => select(ingredient, key));
    const required = new Map<string, number>();
    for (const ingredient of used) {
      const count = (required.get(ingredient) ?? 0) + batches;
      if (!(count <= this.ingredient(ingredient))) return null;
      required.set(ingredient, count);
    }
    return used;
  }
}
