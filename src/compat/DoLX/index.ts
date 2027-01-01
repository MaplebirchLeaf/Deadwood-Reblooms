import Breakthroughs from './Breakthroughs';
import Finance from './Finance';
import Prices from './Prices';
import Robin from './Robin';
import Rent from './Rent';
import Passages from './Passages';
import Scripts from './Scripts';
import Replace from './Replace';
import Combat from './Combat';
import Meetings from './Meetings';
import Avery from './Avery';
import Equipment from './Equipment';
import Audio from './Audio';

// :addon:prepare 早于框架的 :storyinit，此时还没有 StartConfig 和存档变量。
// 只探测需要提前改写的资源，运行期的形态、日程和战斗判定由框架接管。
export default function DoLX(): void {
  const { modLoader } = maplebirch.host;
  const files = modLoader.modSC2DataManager.getSC2DataInfoAfterPatch().scriptFileItems;
  if (!files.getByNameWithOrWithoutPath('xchange.js') || !maplebirch.modUtils.getPassageData('HBSC Bank Branch')) return;
  Replace(maplebirch, files);
  Prices(maplebirch);
  if (maplebirch.get('Breakthroughs')) Breakthroughs(maplebirch);
  if (maplebirch.get('Finance')) {
    Finance(maplebirch);
    Avery(maplebirch);
  }
  if (maplebirch.get('DynamicMusic')) Audio(maplebirch);
  Rent(maplebirch);
  if (maplebirch.get('Romance')) Robin(maplebirch);
  if (maplebirch.get('Equipment')) Equipment(maplebirch);
  Meetings(maplebirch);
  Combat(maplebirch);
  Passages(maplebirch);
  maplebirch.once(':addon:patched', () => Scripts(maplebirch));
}
