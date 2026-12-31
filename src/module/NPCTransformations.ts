import type { Module } from '@scml-dol-maplebirch/types';
import Sydney from './NPCTransformations/Sydney';
import Kin from './NPCTransformations/Kin';
import Debug from './NPCTransformations/Debug';

export default class NPCTransformations implements Module {
  public readonly sydney = new Sydney();
  public readonly kin = new Kin();
  public readonly debug = new Debug(this);

  public constructor(private readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.sydney.apply(this.core);
    if (this.core.get('MoreTransformations')) this.kin.apply(this.core);
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly NPCTransformations: NPCTransformations;
  }
}
