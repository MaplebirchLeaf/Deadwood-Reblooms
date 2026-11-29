import Achievements from './Achievements';
import { DEFAULT_TEMPLE_STATE } from './constants/temple';
import Module from './Module';
import Choir from './Temple/Choir';
import Duties from './Temple/Duties';

export default class Temple extends Module {
  public readonly choir = new Choir();
  public readonly duties = new Duties();

  public constructor(core: typeof maplebirch) {
    super(core, 'Temple', DEFAULT_TEMPLE_STATE);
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
