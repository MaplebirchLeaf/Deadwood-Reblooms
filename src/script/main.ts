import LifeSimulation from './LifeSimulation';
import Romance from './Romance';
import CelestialAnomalies from './CelestialAnomalies';
import DeadwoodReblooms from './DeadwoodReblooms/Options';
import Breakthroughs from './Breakthroughs';
import Finance from './Finance';

DeadwoodReblooms(maplebirch);
if (maplebirch.get('LongerCombat')) maplebirch.tool.addTo('Options', 'deadwood-reblooms-longer-combat-options');
if (maplebirch.get('CelestialAnomalies')) CelestialAnomalies(maplebirch);
if (maplebirch.get('Breakthroughs')) Breakthroughs(maplebirch);
if (maplebirch.get('Finance')) Finance(maplebirch);
if (maplebirch.get('LifeSimulation')) LifeSimulation(maplebirch);
if (maplebirch.get('Romance')) Romance(maplebirch);
