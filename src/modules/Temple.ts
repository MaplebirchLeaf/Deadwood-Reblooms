import Achievements from './Achievements';
import Module from './Module';
import Allowance from './Temple/Allowance';
import Choir from './Temple/Choir';
import Duties from './Temple/Duties';

export default class Temple extends Module {
  public readonly allowance = new Allowance();
  public readonly choir = new Choir();
  public readonly duties = new Duties();

  public constructor(core: typeof maplebirch) {
    super(core, 'Temple');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'Temple');
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Temple: Temple;
  }
}
