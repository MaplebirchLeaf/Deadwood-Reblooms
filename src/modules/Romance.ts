import Achievements from './Achievements';
import Module from './Module';
import Kylar from './Romance/Kylar';
import Robin from './Romance/Robin';
import Sydney from './Romance/Sydney';
import Whitney from './Romance/Whitney';
import { defaults } from './constants/romance';

export default class Romance extends Module {
  public readonly sydney = new Sydney(this.core);
  public readonly robin = new Robin(this.core);
  public readonly whitney = new Whitney(this.core);
  public readonly kylar = new Kylar(this.core);

  public constructor(core: typeof maplebirch) {
    super(core, 'Romance', defaults);
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Romance');
    this.sydney.preInit();
    this.robin.preInit();
    this.whitney.preInit();
    this.kylar.preInit();
  }

  public loadInit(): void {
    this.kylar.lostLamb.loadInit();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Romance: Romance;
  }
}
