import fish from '@/assets/Countryside/fish.yaml';
import crops from '@/assets/Countryside/foodstuff.yaml';
import wine from '@/assets/Countryside/orchard/winery.json';
import blood from '@/assets/MoreTransformations/foodstuff.yaml';

type Stock = Record<string, { amount?: number }>;
type Plot = { plant: string };
type Archive = {
  foodstuff?: Stock;
  stall_stats?: Stock;
  seeds?: string[];
  plots?: [string, number, Plot][];
};
type Inventory = {
  foodstuff: Stock;
  stall_stats?: Stock;
  plants_known: string[];
  plots: Record<string, Plot[]>;
};

export default class Foodstuff {
  public static register(core: typeof maplebirch): void {
    // 日志按存档列出库存。停用其他模组后只隐藏没有定义的食材，保留原库存。
    core.tool.macro.before('journalInventory', () => {
      T.foodstuffKeys = T.foodstuffKeys.filter((key: string) => setup.foodstuff[key]);
    });
    const keys = (source: string) => Object.keys(core.yaml.load(source) as object);
    const modules = {
      Countryside: core.get('Countryside') ? [] : [...keys(crops), ...keys(fish), ...wine.recipes.filter(recipe => !recipe.vanilla).map(recipe => recipe.product)],
      MoreTransformations: core.get('MoreTransformations') ? [] : keys(blood)
    };

    // 原版存档会按种子查成就，DoLX 会删除目录外的食材。读档时连同回溯页一起处理。
    core.on(':onLoad', ({ saveObj }) => {
      for (const [name, items] of Object.entries(modules)) {
        const hidden = new Set(items.filter(key => !setup.foodstuff[key]));
        for (const { variables } of saveObj.state.history) {
          const state = variables[name] as { storedFood?: Archive };
          if (!state || !variables.foodstuff) continue;
          const vars = variables as unknown as Inventory;
          if (hidden.size) Foodstuff.store(vars, state, hidden);
          else if (state.storedFood) {
            Foodstuff.restore(vars, state.storedFood);
            delete state.storedFood;
          }
        }
      }
    });
  }

  private static store(vars: Inventory, state: { storedFood?: Archive }, hidden: Set<string>): void {
    const saved = state.storedFood ?? {};
    for (const field of ['foodstuff', 'stall_stats'] as const) {
      const stock = vars[field];
      if (!stock) continue;
      for (const key of hidden) {
        const item = stock[key];
        if (!item) continue;
        if (item.amount !== 0 || Object.keys(item).length > 1) (saved[field] ??= {})[key] = item;
        delete stock[key];
      }
    }
    const seeds = vars.plants_known?.filter(key => hidden.has(key));
    if (seeds?.length) {
      saved.seeds = seeds;
      vars.plants_known = vars.plants_known.filter(key => !hidden.has(key));
    }
    for (const [area, plots] of Object.entries(vars.plots ?? {})) {
      if (!Array.isArray(plots)) continue;
      plots.forEach((plot, index) => {
        if (!hidden.has(plot?.plant)) return;
        (saved.plots ??= []).push([area, index, plot]);
        plots[index] = { ...plot, ...setup.tending.plot_base };
      });
    }
    if (Object.keys(saved).length) state.storedFood = saved;
  }

  private static restore(vars: Inventory, saved: Archive): void {
    Object.assign(vars.foodstuff, saved.foodstuff);
    if (saved.stall_stats) Object.assign((vars.stall_stats ??= {}), saved.stall_stats);
    if (saved.seeds) vars.plants_known.pushUnique(...saved.seeds);
    // 停用期间改种过的地块以当前作物为准。
    for (const [area, index, plot] of saved.plots ?? []) {
      if (vars.plots[area]?.[index]?.plant === 'none') vars.plots[area][index] = plot;
    }
  }
}
