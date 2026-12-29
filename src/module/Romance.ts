import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Romance.yaml';
import feats from '@/assets/Romance/achievements.json';
import convertRomance from '@/migrations/Romance';
import Courtship from './Romance/Courtship';
import Robin from './Romance/Robin';
import Kylar from './Romance/Kylar';
import Whitney from './Romance/Whitney';
import Sydney from './Romance/Sydney';
import preview from './Romance/Debug';
import previews from '@/assets/Romance/previews.yaml';

class Romance implements Module {
  public readonly courtship: Courtship;
  public readonly kylar: Kylar;
  public readonly whitney = new Whitney();
  public readonly robin: Robin;
  public readonly sydney: Sydney;
  public readonly preview = preview;
  public readonly scenes: Record<string, [en: string, cn: string, passage: string, time: number, ...required: string[]]>;
  public readonly defaults: { state: typeof V.Romance; equipment: { love: number; cost: number }[]; weekly_profit: number; transfer_fee: number };
  public constructor(private readonly core: typeof maplebirch) {
    this.courtship = new Courtship(core);
    this.scenes = core.yaml.load(previews) as typeof this.scenes;
    this.defaults = core.yaml.load(yaml) as typeof this.defaults;
    this.robin = new Robin(core, this.defaults.equipment, this.defaults.weekly_profit);
    this.sydney = new Sydney(core);
    this.kylar = new Kylar(core);
  }
  public loadInit(): void {
    if (V.Romance && this.kylar.lostLamb.active) this.kylar.lostLamb.sync();
  }
  public preInit(): void {
    this.core.on(':variable', source => {
      this.core.utils.fill(V, { Romance: this.defaults.state });
      if (source === 'backComp') convertRomance(V.Romance);
    });
    for (const { id, ...config } of feats) this.core.tool.patch.feats.add(id, config);
    this.courtship.register();
    this.sydney.preInit();
    this.robin.preInit();
    const settle = () => this.robin.settle();
    this.core.dynamic.Time.add('onWeek', ':deadwood-reblooms-robin-income', { exact: true, action: settle });
    this.core.dynamic.Time.add('onTimeTravel', ':deadwood-reblooms-robin-income', {
      priority: 2,
      cond: data => data.direction === 'forward' && !!data.exactPoints?.week,
      action: settle
    });
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Romance: Romance;
  }
}
export default Romance;
