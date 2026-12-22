import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Romance.yaml';
import Robin, { type RobinState } from './Romance/Robin';
import preview from './Romance/Debug';

class Romance implements Module {
  public readonly robin: Robin;
  public readonly preview = preview;

  public constructor(private readonly core: typeof maplebirch) {
    const { state, equipment, weekly_profit } = core.yaml.load(yaml) as {
      state: { robin: RobinState };
      equipment: { love: number; cost: number }[];
      weekly_profit: number;
    };
    this.robin = new Robin(equipment, weekly_profit);
    core.on(':variable', () => core.utils.fill(V, { Romance: state }));
  }

  public preInit(): void {
    this.core.on(':passagestart', () => {
      const title = this.core.passage.title;
      if (title === "Robin's Lemonade Help") this.robin.help('lemonade');
      if (title === 'Robin Chocolate Help') this.robin.help('chocolate');
    });
    this.core.dynamic.Time.add('onWeek', ':deadwood-reblooms-stall-income', { exact: true, action: () => this.robin.settle() });
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Romance: Romance;
  }
}

export default Romance;
