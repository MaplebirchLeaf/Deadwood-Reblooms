import DeadwoodReblooms from './DeadwoodReblooms';
import UnLockCheatAndCombatStatusDisplay from './UnLockCheatAndCombatStatusDisplay';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';
import IncantationCheatCollection from './IncantationCheatCollection';
import LongerCombat from './LongerCombat';
import CelestialAnomalies from './CelestialAnomalies';
import NPCSidebarPortrait from './NPCSidebarPortrait';
import Breakthroughs from './Breakthroughs';
import Finance from './Finance';

maplebirch.define('DeadwoodReblooms', new DeadwoodReblooms(maplebirch), ['var', 'char']);
maplebirch.define('UnLockCheatAndCombatStatusDisplay', new UnLockCheatAndCombatStatusDisplay(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('MoreLoveInterestsAndNPCAvatars', new MoreLoveInterestsAndNPCAvatars(maplebirch), ['DeadwoodReblooms', 'tool', 'dynamic']);
maplebirch.define('IncantationCheatCollection', new IncantationCheatCollection(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('LongerCombat', new LongerCombat(maplebirch), ['DeadwoodReblooms', 'var', 'combat', 'tool', 'dynamic']);
maplebirch.define('CelestialAnomalies', new CelestialAnomalies(maplebirch), ['DeadwoodReblooms', 'var', 'dynamic', 'tool']);
maplebirch.define('NPCSidebarPortrait', new NPCSidebarPortrait(maplebirch), ['DeadwoodReblooms', 'npc']);
maplebirch.define('Breakthroughs', new Breakthroughs(maplebirch), ['DeadwoodReblooms', 'var', 'char', 'npc', 'combat', 'tool', 'dynamic']);
maplebirch.define('Finance', new Finance(maplebirch), ['DeadwoodReblooms', 'var', 'npc', 'tool', 'dynamic']);
