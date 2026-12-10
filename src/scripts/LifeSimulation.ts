import Phone from './LifeSimulation/Phone';
import HistoryProject from './LifeSimulation/School/HistoryProject';
import ForestLake from './LifeSimulation/ForestLake';
import Gym from './LifeSimulation/Gym';
import School from './LifeSimulation/School';
import SchoolNPCs from './LifeSimulation/School/NPCs';
import CrossEvents from './LifeSimulation/School/CrossEvents';
import Casino from './LifeSimulation/Casino';
import PoolParty from './LifeSimulation/School/PoolParty';
import PartnerMedicine from './LifeSimulation/PartnerMedicine';

export default function LifeSimulation(maplebirch: typeof window.maplebirch): void {
  Phone(maplebirch);
  HistoryProject(maplebirch);
  ForestLake(maplebirch);
  Gym(maplebirch);
  School(maplebirch);
  SchoolNPCs(maplebirch);
  CrossEvents(maplebirch);
  Casino(maplebirch);
  PoolParty(maplebirch);
  PartnerMedicine(maplebirch);
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-body-growth-clinic-link'], passage: 'Hospital Foyer' });
  maplebirch.tool.inject({
    locationPassage: {
      'Hospital Foyer': [{ src: '<<pillicon>>', applybefore: '<<deadwood-reblooms-virginity-restoration-link>>\n\t\t', expected: 1 }]
    }
  });
}
