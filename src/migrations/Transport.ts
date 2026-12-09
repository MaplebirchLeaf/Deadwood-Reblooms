import type { SeaState } from '../modules/Transport/Sea';

type Cruise = Extract<SeaState['liner'], object> & { companion?: string; companions?: string[] };
type LegacySea = Pick<SeaState, 'liner' | 'liner_companions'> & { liner_companion?: string };

export default class Transport {
  public static restore(variables: Record<string, any>): void {
    for (const state of [variables, variables.frozenValues]) {
      const sea: LegacySea | undefined = state?.Transport?.sea;
      if (!sea) continue;
      const cruise = typeof sea.liner === 'object' ? (sea.liner as Cruise) : undefined;
      const guest = cruise?.companion ?? sea.liner_companion;
      if (cruise?.companions) sea.liner_companions = [...new Set(cruise.companions)];
      else if (guest && !sea.liner_companions?.length) sea.liner_companions = [guest];
      delete sea.liner_companion;
      if (cruise) {
        delete cruise.companion;
        delete cruise.companions;
      }
    }
  }
}
