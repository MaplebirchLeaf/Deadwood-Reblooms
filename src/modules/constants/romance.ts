import type { RemyState } from '../Romance/Remy';
import type { DateProgress } from '../Romance/Courtship';
import type { KylarState } from './romance/kylar';
import type { RobinState } from './romance/robin';
import type { SydneyState } from './romance/sydney';
import type { WhitneyState } from './romance/whitney';

export interface RomanceState {
  remy: RemyState;
  sydney: SydneyState;
  robin: RobinState;
  whitney: WhitneyState;
  kylar: KylarState;
  dates?: Partial<Record<'wren' | 'mason', DateProgress>>;
}
