import Bailey from '../Bailey';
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
export default class DoLX {
  public static register(core: typeof maplebirch): void {
    const { modLoader } = core.host;
    const files = modLoader.modSC2DataManager.getSC2DataInfoAfterPatch().scriptFileItems;
    if (!files.getByNameWithOrWithoutPath('xchange.js') || !core.modUtils.getPassageData('HBSC Bank Branch')) return;
    Replace.register(core, files);
    Prices.register(core);
    if (core.get('Breakthroughs')) Breakthroughs.register(core);
    if (core.get('Finance')) {
      Finance.register(core);
      Avery.register(core);
    }
    if (core.get('DynamicMusic')) Audio.register(core);
    Rent.register(core);
    Bailey.register(core);
    if (core.get('Romance')) Robin.register(core);
    if (core.get('Equipment')) Equipment.register(core);
    Meetings.register(core);
    Combat.register(core);
    Passages.register(core);
    core.once(':addon:patched', () => Scripts.register(core));
  }
}
