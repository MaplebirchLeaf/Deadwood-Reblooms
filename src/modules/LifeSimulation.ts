import Achievements from './Achievements';
import Module from './Module';
import AcademicHonours from './LifeSimulation/School/AcademicHonours';
import School from './LifeSimulation/School';
import Casino from './LifeSimulation/Casino';
import Gym from './LifeSimulation/Gym';
import PoolParty from './LifeSimulation/School/PoolParty';
import PartnerMedicine from './LifeSimulation/PartnerMedicine';
import BodyGrowth from './LifeSimulation/BodyGrowth';
import Symbiosis from './LifeSimulation/Symbiosis';

class LifeSimulation extends Module {
  public readonly casino = new Casino(this.core);
  public readonly academics = new AcademicHonours();
  public readonly school = new School();
  public readonly gym = new Gym(this.core);
  public readonly bodyGrowth = new BodyGrowth(this.core, this.gym);
  public readonly pool_party = new PoolParty(this.core);
  public readonly partner_medicine = new PartnerMedicine(this.core);
  public readonly symbiosis = new Symbiosis();

  public constructor(core: typeof maplebirch) {
    super(core, 'LifeSimulation');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'LifeSimulation');
    this.pool_party.preInit();
    this.bodyGrowth.preInit();
    this.symbiosis.preInit(this.core);
    this.core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-school-locker', { exact: true, action: () => this.school.checkLocker() });
    this.core.dynamic.regTimeEvent('onHour', ':deadwood-reblooms-school-lake-notes', {
      action: ({ prev }) => {
        if (prev) this.school.exhibition.deliverNotes(prev);
      }
    });
    this.gym.preInit();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly LifeSimulation: LifeSimulation;
  }
}

export default LifeSimulation;
