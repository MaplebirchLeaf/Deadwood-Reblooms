import { DEFAULT_KYLAR_STATE, type KylarState } from './romance/kylar';
import { DEFAULT_ROBIN_STATE, type RobinState } from './romance/robin';
import { DEFAULT_SYDNEY_STATE, type SydneyState } from './romance/sydney';
import { DEFAULT_WHITNEY_STATE, type WhitneyState } from './romance/whitney';

export interface RomanceState {
  sydney: SydneyState;
  robin: RobinState;
  whitney: WhitneyState;
  kylar: KylarState;
}

export const defaults: RomanceState = {
  sydney: DEFAULT_SYDNEY_STATE,
  robin: DEFAULT_ROBIN_STATE,
  whitney: DEFAULT_WHITNEY_STATE,
  kylar: DEFAULT_KYLAR_STATE
};
