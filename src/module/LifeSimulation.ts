import preview from './LifeSimulation/Debug';
import Debug from './DeadwoodReblooms/Debug';
import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/LifeSimulation.yaml';
import feats from '@/assets/LifeSimulation/achievements.json';
import BaileyRent from './LifeSimulation/BaileyRent';
import School, { type SchoolState } from './LifeSimulation/School';
import Gym, { type GymState } from './LifeSimulation/Gym';
import PoolParty, { type PoolPartyState } from './LifeSimulation/School/PoolParty';
import PartnerMedicine, { type PartnerMedicineState } from './LifeSimulation/PartnerMedicine';
import BodyGrowth, { type BodyGrowthState } from './LifeSimulation/BodyGrowth';
import Symbiosis from './LifeSimulation/Symbiosis';
import type { HistoryProjectState } from './LifeSimulation/School/Exhibition';

export interface LifeSimulationState {
  symbiosis_granted: boolean;
  bailey_rent_debt: number;
  body_growth: BodyGrowthState;
  history_project: HistoryProjectState;
  partner_medicine: PartnerMedicineState;
  school: SchoolState;
  gym: GymState;
  pool_party: PoolPartyState;
}

class LifeSimulation implements Module {
  public readonly defaults: { state: LifeSimulationState; options: Record<string, boolean>; physique_by_size: number[]; gym_fees: Gym['fees'] };

  public get testing(): boolean {
    return Debug.testing('LifeSimulation');
  }

  public readonly preview = preview;

  public readonly rent = new BaileyRent();
  public readonly school = new School();
  public readonly gym: Gym;
  public readonly bodyGrowth: BodyGrowth;
  public readonly pool_party: PoolParty;
  public readonly partner_medicine: PartnerMedicine;
  public readonly symbiosis = new Symbiosis();

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as typeof this.defaults;
    this.gym = new Gym(this.core, this.defaults.gym_fees);
    this.bodyGrowth = new BodyGrowth(this.core, this.gym, this.defaults.physique_by_size);
    this.pool_party = new PoolParty(this.core);
    this.partner_medicine = new PartnerMedicine(this.core);
  }

  public preInit(): void {
    const { state, options } = this.defaults;
    this.core.var.options.define('LifeSimulation', options);
    this.core.on(':variable', () => this.core.utils.fill(V, { LifeSimulation: state }));
    for (const { id, ...config } of feats) this.core.tool.patch.feats.add(id, config);
    this.rent.preInit(this.core);
    this.pool_party.preInit();
    this.bodyGrowth.preInit();
    this.symbiosis.preInit(this.core);
    this.core.dynamic.Time.add('onHour', ':deadwood-reblooms-school-locker', { exact: true, action: () => this.school.locker.check() });
    this.gym.preInit();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly LifeSimulation: LifeSimulation;
  }
}

export default LifeSimulation;
