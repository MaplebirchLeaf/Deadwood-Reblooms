// ./src/scripts/LifeSimulation.ts

import AcademicHonours from './LifeSimulation/AcademicHonours';
import HistoryProject from './LifeSimulation/HistoryProject';
import Gym from './LifeSimulation/Gym';
import School from './LifeSimulation/School';
import SchoolNPCs from './LifeSimulation/SchoolNPCs';
import Weapons from './LifeSimulation/Weapons';
import Medicine from './LifeSimulation/Medicine';
import Kitchen from './LifeSimulation/Kitchen';
import Casino from './LifeSimulation/Casino';
import PoolParty from './LifeSimulation/PoolParty';
import Hands from './LifeSimulation/Hands';
import PartnerMedicine from './LifeSimulation/PartnerMedicine';
import LakeMason from './LifeSimulation/LakeMason';
import Eden from './LifeSimulation/Eden';

export default function LifeSimulation(maplebirch: typeof window.maplebirch): void {
  AcademicHonours(maplebirch);
  HistoryProject(maplebirch);
  Gym(maplebirch);
  School(maplebirch);
  SchoolNPCs(maplebirch);
  Weapons(maplebirch);
  Medicine(maplebirch);
  Kitchen(maplebirch);
  maplebirch.tool.addTo('Statistics', 'deadwood-school-statistics', 'deadwood-body-growth-statistics', 'deadwood-casino-statistics');
  maplebirch.tool.addTo('Cheats', 'deadwood-school-cheats', 'deadwood-medicine-cheats', 'deadwood-body-growth-cheats');
  Casino(maplebirch);
  PoolParty(maplebirch);
  Hands(maplebirch);
  PartnerMedicine(maplebirch);
  LakeMason(maplebirch);
  Eden(maplebirch);
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-body-growth-clinic-link'], passage: 'Hospital Foyer' });
}
