import DeadwoodReblooms from './DeadwoodReblooms';
import UnLockCheatAndCombatStatusDisplay from './UnLockCheatAndCombatStatusDisplay';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';
import IncantationCheatCollection from './IncantationCheatCollection';

maplebirch.define('DeadwoodReblooms', new DeadwoodReblooms(maplebirch), ['var', 'char']);
maplebirch.define('UnLockCheatAndCombatStatusDisplay', new UnLockCheatAndCombatStatusDisplay(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('MoreLoveInterestsAndNPCAvatars', new MoreLoveInterestsAndNPCAvatars(maplebirch), ['DeadwoodReblooms', 'tool', 'dynamic']);
maplebirch.define('IncantationCheatCollection', new IncantationCheatCollection(maplebirch), ['DeadwoodReblooms', 'tool']);
