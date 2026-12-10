import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import { npc_size_patch } from '../scripts/Breakthroughs/PenisSize';
import Bike from './Bike';
import Boot from './DoLX/Boot';
import Finance from './DoLX/Finance';
import Passages from './DoLX/Passages';
import Trinity from './DoLX/Trinity';
import Breakthroughs from './DoLX/Breakthroughs';
import Hands from './DoLX/Hands';
import Source from './DoLX/Source';
import Raven from './DoLX/Raven';
import PrivateRooms from './DoLX/PrivateRooms';

export default function DoLX(core: MaplebirchCore): void {
  configure(core);
  // 源码阶段重新读取合并后的底版。
  core.once(':addon:beforePatch', () => Source(core));
}

function configure(core: MaplebirchCore): void {
  const { SC2DataManager } = core.services.addonPlugin;
  const data = SC2DataManager.getSC2DataInfoAfterPatch();
  if (!data.scriptFileItems.getByNameWithOrWithoutPath('xchange.js')) return;

  Boot(core);
  Finance(core);
  Passages(core);
  Trinity(core);
  if (data.passageDataItems.map.get('Widgets Mirror')?.content.includes('<<widget "tfDescValidList">>')) Raven(core);
  if (data.scriptFileItems.getByNameWithOrWithoutPath('autism-spectrum.js')) PrivateRooms(core);
  Bike(core);
  // DoLX 将兴奋与高潮进度分开，延长遭遇只重置高潮进度。
  const longerCombat = core.get('LongerCombat');
  if (longerCombat) longerCombat.climaxStat = 'enemypleasure';
  const { widgetPassage, locationPassage } = core.tool.zone;
  // DoLX 在作弊按钮外又包了一层相同判断，两处都需解除，保留跳舞、战斗和起始页限制。
  if (locationPassage.StoryCaption) {
    locationPassage.StoryCaption = locationPassage.StoryCaption.map(rule =>
      rule.src === ' and $cheatsEnabled is true' ? { srcmatchgroup: / and \$cheatsEnabled is true/g, to: '', expected: 2 } : rule
    );
  }
  Breakthroughs(core);
  const finance = core.get('Finance');
  if (finance) {
    // 医疗减免沿用 DoLX 的通胀显示、余额判定与两条原生治疗分支。
    const canAfford = finance.medical.canAfford;
    finance.medical.canAfford = amount => setup.inflation?.canAfford(amount, 'hospitalParasiteRemoval') ?? canAfford(amount);
    const hospitalRules = locationPassage['Hospital Parasite'] ?? [];
    locationPassage['Hospital Parasite'] = [
      ...hospitalRules.filter(rule => !rule.to?.includes('.medical.') && rule.to !== '<<deadwood-reblooms-hospital-private-link>>'),
      { srcmatchgroup: /<<printprice 25000>>/g, to: '<<printprice `maplebirch.get("Finance").medical.fee`>>', expected: 4 },
      { srcmatchgroup: /25000(?=, ["']hospitalParasiteRemoval["']\))/g, to: 'maplebirch.get("Finance").medical.fee', expected: 2 },
      { srcmatchgroup: /<<money -25000 ["']hospitalParasiteRemoval["']>>/g, to: '<<run maplebirch.get("Finance").medical.pay()>>', expected: 2 }
    ];
  }
  // DoLX 已有独立 NPC 第 5 档，仅移除本模组为原版补缺的三组规则。
  for (const title of ['Widgets Effects Man', 'Widgets Combat Man-Combat', 'Widgets Ejaculation']) {
    const rules = widgetPassage[title];
    if (rules) widgetPassage[title] = rules.filter(rule => rule.srcmatch?.source !== npc_size_patch.srcmatch.source || !rule.to?.startsWith('$1<<case 5>><<deadwood-reblooms-npc-size-five-'));
  }
  if (core.get('Equipment')) Hands(core, data.passageDataItems.map.get('Widgets Wardrobe')?.content);
}
