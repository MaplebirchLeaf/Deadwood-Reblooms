import DeadwoodReblooms from './DeadwoodReblooms';
import UnLockCheatAndCombatStatusDisplay from './UnLockCheatAndCombatStatusDisplay';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';
import IncantationCheatCollection from './IncantationCheatCollection';
import LongerCombat from './LongerCombat';

maplebirch.define('DeadwoodReblooms', new DeadwoodReblooms(maplebirch), ['var', 'char']);
maplebirch.define('UnLockCheatAndCombatStatusDisplay', new UnLockCheatAndCombatStatusDisplay(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('MoreLoveInterestsAndNPCAvatars', new MoreLoveInterestsAndNPCAvatars(maplebirch), ['DeadwoodReblooms', 'tool', 'dynamic']);
maplebirch.define('IncantationCheatCollection', new IncantationCheatCollection(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('LongerCombat', new LongerCombat(maplebirch), ['DeadwoodReblooms', 'var', 'combat', 'tool', 'dynamic']);
