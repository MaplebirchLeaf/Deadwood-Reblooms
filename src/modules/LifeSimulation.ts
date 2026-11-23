import Achievements from './Achievements';
import Module from './Module';
import AcademicHonours from './LifeSimulation/AcademicHonours';
import School from './LifeSimulation/School';
import Casino from './LifeSimulation/Casino';
import Weapons from './LifeSimulation/Weapons';
import Medicine from './LifeSimulation/Medicine';
import Gym from './LifeSimulation/Gym';
import PoolParty from './LifeSimulation/PoolParty';
import Hands from './LifeSimulation/Hands';
import PartnerMedicine from './LifeSimulation/PartnerMedicine';
import BodyGrowth from './LifeSimulation/BodyGrowth';
import { DEFAULT_LIFE_SIMULATION_STATE } from './constants/life-simulation';

class LifeSimulation extends Module {
  public readonly casino = new Casino(this.core);
  public readonly academics = new AcademicHonours();
  public readonly school = new School();
  public readonly weapons = new Weapons();
  public readonly medicine = new Medicine(this.core);
  public readonly gym = new Gym(this.core);
  public readonly bodyGrowth = new BodyGrowth(this.core, this.gym);
  public readonly pool_party = new PoolParty(this.core);
  public readonly hands = new Hands(this.core);
  public readonly partner_medicine = new PartnerMedicine(this.core);

  public constructor(core: typeof maplebirch) {
    super(core, 'LifeSimulation', DEFAULT_LIFE_SIMULATION_STATE);
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'LifeSimulation');
    this.pool_party.preInit();
    this.medicine.preInit();
    this.core.on(':variable', () => this.hands.setup());

    this.bodyGrowth.preInit();
    this.core.dynamic.regTimeEvent('onHour', ':deadwood-school-locker', { exact: true, action: () => this.school.checkLocker() });
    this.gym.preInit();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly LifeSimulation: LifeSimulation;
  }
}

export default LifeSimulation;
