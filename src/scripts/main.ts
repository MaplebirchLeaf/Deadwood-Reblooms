import DoLP from '../compat/DoLP';
import DoLX from '../compat/DoLX';
import NewWorld from '../compat/NewWorld';
import AveryRent from '../compat/AveryRent';
import { wrap } from '../compat/Framework';
import DeadwoodReblooms from './DeadwoodReblooms';
import MoreLoveInterestsAndNPCAvatars from './MoreLoveInterestsAndNPCAvatars';
import CelestialAnomalies from './CelestialAnomalies';
import MoreTransformations from './MoreTransformations';
import NPCTransformations from './NPCTransformations';
import NPCSidebarPortrait from './NPCSidebarPortrait';
import Breakthroughs from './Breakthroughs';
import Resolve from './Resolve';
import Finance from './Finance';
import LifeSimulation from './LifeSimulation';
import Recipes from './LifeSimulation/School/Recipes';
import Equipment from './Equipment';
import Romance from './Romance';
import Countryside from './Countryside';
import Fishing from './Countryside/Fishing';
import Quince from './Countryside/Orchard/Quince';
import WineProducts from './Countryside/Orchard/WineProducts';
import BirdTower from './BirdTower';
import Transport from './Transport';
import StreetLife from './StreetLife';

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
if (maplebirch.get('BirdTower')) BirdTower(maplebirch);
if (maplebirch.get('Romance')) Romance(maplebirch);
if (maplebirch.get('LifeSimulation')) LifeSimulation(maplebirch);
Equipment(maplebirch);
if (maplebirch.get('Countryside')) Countryside(maplebirch);
// 离开果园的食品归原版随身库存，停用田园纪事也保留目录。
Quince(maplebirch);
WineProducts(maplebirch);
Fishing(maplebirch);
Recipes(maplebirch);
// 原版送礼把菜名传给 wearProp，模组的手持图按食物 ID 命名。
wrap(maplebirch, 'wearProp', function (next) {
  const gift = V.gift;
  if (typeof gift === 'string' && (gift === 'onion_oatcake' || gift === 'braised_tench' || gift.startsWith('deadwood_reblooms_'))) {
    const item = setup.foodstuff[gift];
    const suffix = item?.food?.handheld_gift ? ' gift' : '';
    if (item && this.args[0] === T.gift && T.gift === item.name + suffix) this.args[0] = gift + suffix;
  }
  return next();
});
if (maplebirch.get('Transport')) Transport(maplebirch);
// 武器类型说明随服装目录加载。
StreetLife(maplebirch);
maplebirch.tool.addTo('Journal', 'deadwood-reblooms-journal');
maplebirch.tool.addTo('Cheats', 'deadwood-reblooms-mod-cheats');

// 底版适配在模组补丁登记完成后应用。
DoLP(maplebirch);
DoLX(maplebirch);
NewWorld(maplebirch);
AveryRent(maplebirch);
