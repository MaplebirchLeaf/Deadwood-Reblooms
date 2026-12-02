import Achievements from './Achievements';
import Module from './Module';
import Desire from './Romance/Desire';
import Kylar from './Romance/Kylar';
import Mason from './Romance/Mason';
import Remy from './Romance/Remy';
import Robin from './Romance/Robin';
import Sydney from './Romance/Sydney';
import Whitney from './Romance/Whitney';
import Wren from './Romance/Wren';
import { defaults } from './constants/romance';

export default class Romance extends Module {
  public readonly desire = new Desire();
  public readonly wren = new Wren(this.core);
  public readonly mason = new Mason(this.core);
  public readonly remy = new Remy(this.core);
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
    this.wren.preInit();
    this.mason.preInit();
    this.remy.preInit();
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
