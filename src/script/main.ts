import CelestialAnomalies from './CelestialAnomalies';
import DeadwoodReblooms from './DeadwoodReblooms/Options';

DeadwoodReblooms(maplebirch);
if (maplebirch.get('LongerCombat')) maplebirch.tool.addTo('Options', 'deadwood-reblooms-longer-combat-options');
if (maplebirch.get('CelestialAnomalies')) CelestialAnomalies(maplebirch);
