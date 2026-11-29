import DoLP from '../compat/DoLP';
import DoLX from '../compat/DoLX';
import NewWorld from '../compat/NewWorld';
import AveryRent from '../compat/AveryRent';
import RevelationNotice from '../compat/Revelation';
import DeadwoodReblooms from './DeadwoodReblooms';
import Food from './DeadwoodReblooms/Food';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';
import CelestialAnomalies from './CelestialAnomalies';
import MoreTransformations from './MoreTransformations';
import NPCTransformations from './NPCTransformations';
import NPCSidebarPortrait from './NPCSidebarPortrait';
import Breakthroughs from './Breakthroughs';
import Resolve from './Resolve';
import Finance from './Finance';
import LifeSimulation from './LifeSimulation';
import Equipment from './Equipment';
import Romance from './Romance';
import Temple from './Temple';
import Countryside from './Countryside';
import Fishing from './Countryside/Fishing';
import BirdTower from './BirdTower';
import Transport from './Transport';
import StreetLife from './StreetLife';

RevelationNotice(maplebirch);
if (maplebirch.get('DeadwoodReblooms')) DeadwoodReblooms(maplebirch);
if (maplebirch.get('MoreLoveInterestsAndNPCAvatars')) MoreLoveInterestsAndNPCAvatars(maplebirch);
if (maplebirch.get('LongerCombat')) maplebirch.tool.addTo('Options', 'deadwood-reblooms-longer-combat-options');
if (maplebirch.get('CelestialAnomalies')) CelestialAnomalies(maplebirch);
if (maplebirch.get('DynamicMusic')) maplebirch.tool.addTo('Options', 'deadwood-reblooms-dynamic-music-options');
if (maplebirch.get('MoreTransformations')) MoreTransformations(maplebirch);
if (maplebirch.get('NPCTransformations')) NPCTransformations(maplebirch);
if (maplebirch.get('NPCSidebarPortrait')) NPCSidebarPortrait(maplebirch);
if (maplebirch.get('Finance')) Finance(maplebirch);
if (maplebirch.get('Breakthroughs')) Breakthroughs(maplebirch);
// 停用理智模块时，场景仍可能调用其宏。
Resolve(maplebirch);
BirdTower(maplebirch);
Romance(maplebirch);
Temple(maplebirch);
if (maplebirch.get('LifeSimulation')) LifeSimulation(maplebirch);
Equipment(maplebirch);
if (maplebirch.get('Countryside')) Countryside(maplebirch);
Food.init(maplebirch);
Fishing(maplebirch);
if (maplebirch.get('Transport')) Transport(maplebirch);
// 武器类型说明随服装目录加载。
StreetLife(maplebirch);

// 底版适配在模组补丁登记完成后应用。
DoLP(maplebirch);
DoLX(maplebirch);
NewWorld(maplebirch);
AveryRent(maplebirch);
