import DeadwoodReblooms from './DeadwoodReblooms';
import UnLockCheatAndCombatStatusDisplay from './UnLockCheatAndCombatStatusDisplay';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';

maplebirch.define('DeadwoodReblooms', new DeadwoodReblooms(maplebirch), ['var', 'char']);
maplebirch.define('UnLockCheatAndCombatStatusDisplay', new UnLockCheatAndCombatStatusDisplay(maplebirch), ['DeadwoodReblooms', 'tool']);
maplebirch.define('MoreLoveInterestsAndNPCAvatars', new MoreLoveInterestsAndNPCAvatars(maplebirch), ['DeadwoodReblooms', 'tool', 'dynamic']);
