import type Finance from '../../Finance';
import type Robin from '../Robin';

export default abstract class Shared {
  public constructor(protected readonly robin: Robin) {}

  protected get state() {
    return this.robin.state;
  }

  protected get finance(): Finance | undefined {
    return this.robin.core.get('Finance');
  }
}
