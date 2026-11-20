// ./src/compat/DoLX.ts

import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import { npc_size_patch } from '../scripts/VanillaPlus/PenisSize';
import adaptFinance from './DoLX/Finance';
import adaptPassages from './DoLX/Passages';
import adaptBoot from './DoLX/Boot';
import adaptTrinity from './DoLX/Trinity';
import adaptBike from './Bike';
import patchSource from './DoLX/Source';

export default function DoLX(maplebirch: MaplebirchCore): void {
  const data = maplebirch.services.addonPlugin.SC2DataManager.getSC2DataInfoAfterPatch();
  if (data.scriptFileItems.getByNameWithOrWithoutPath('xchange.js')) {
    adaptBoot(maplebirch);
    adaptFinance(maplebirch);
    adaptPassages(maplebirch);
    adaptTrinity(maplebirch);
    adaptBike(maplebirch);
    // DoLX 将兴奋与高潮进度分开，延长遭遇只重置高潮进度。
    const longerCombat = maplebirch.get('LongerCombat');
    if (longerCombat) longerCombat.climaxStat = 'enemypleasure';
    const zone = maplebirch.tool.zone;
    // DoLX 在作弊按钮外又包了一层相同判断，两处都需解除，保留跳舞、战斗和起始页限制。
    if (zone.locationPassage.StoryCaption) {
      zone.locationPassage.StoryCaption = zone.locationPassage.StoryCaption.map(rule =>
        rule.src === ' and $cheatsEnabled is true' ? { srcmatchgroup: / and \$cheatsEnabled is true/g, to: '', expected: 2 } : rule
      );
    }
    if (maplebirch.get('VanillaPlus')) {
      // DoLX 按生效等级显示恶魔特质，保留原生称号、收益及副作用说明，只追加新增效果。
      if (zone.widgetPassage.Traits) {
        zone.widgetPassage.Traits = zone.widgetPassage.Traits.map(rule =>
          rule.to === '$1maplebirch.t("deadwood-reblooms:VanillaPlus:divineTransformations:trait:demon:text"),'
            ? {
                ...rule,
                srcmatch: /(has: effectiveTransformationLevel\("demon"\) gte 6,\s*text: )([^\r\n]+),/,
                to: '$1$2 + " " + maplebirch.t("deadwood-reblooms:VanillaPlus:divineTransformations:trait:demon:bonus"),'
              }
            : rule
        );
      }
      // AMC 公式在下方单独处理，只移除对应的原版规则，其余钳制、作弊和战斗补丁照常接入。
      const attributes = ['beauty', 'physique', 'willpower'];
      const vanillaStatRules: Record<string, string[]> = {
        'Widgets Clamp': attributes.map(stat => `Math\\.clamp\\(\\$${stat},`),
        Widgets: ['Math\\.clamp\\(\\$physique,'],
        Cheats: attributes.map(stat => `\\$${stat} "${stat}"`),
        'Widgets Difficulty': ['currentSkillValue\\("seductionskill"\\)']
      };
      for (const [title, patterns] of Object.entries(vanillaStatRules)) {
        if (zone.widgetPassage[title]) {
          zone.widgetPassage[title] = zone.widgetPassage[title].filter(
            rule =>
              !(rule.to ?? rule.applyafter ?? rule.applybefore ?? '').includes('maplebirch.get("VanillaPlus")') ||
              !patterns.some(pattern => (rule.srcmatch?.source ?? rule.srcmatchgroup?.source ?? '').includes(pattern))
          );
        }
      }
    }
    if (maplebirch.get('Finance')) {
      // 医疗减免沿用 DoLX 的通胀显示、余额判定与两条原生治疗分支。
      const hospital = maplebirch.tool.zone.locationPassage['Hospital Parasite'] ?? [];
      maplebirch.tool.zone.locationPassage['Hospital Parasite'] = [
        ...hospital.filter(rule => !rule.to?.includes('donations.aid.fee')),
        { srcmatchgroup: /<<printprice 25000>>/g, to: '<<printprice `maplebirch.get("Finance").donations.aid.fee`>>', expected: 4 },
        { srcmatchgroup: /25000(?=, ["']hospitalParasiteRemoval["']\))/g, to: 'maplebirch.get("Finance").donations.aid.fee', expected: 2 },
        { srcmatchgroup: /<<money -25000 (?=["']hospitalParasiteRemoval["']>>)/g, to: '<<money `-maplebirch.get("Finance").donations.aid.fee` ', expected: 2 }
      ];
    }
    // DoLX 已有独立 NPC 第 5 档，仅移除本模组为原版补缺的三组规则。
    for (const title of ['Widgets Effects Man', 'Widgets Combat Man-Combat', 'Widgets Ejaculation']) {
      const rules = maplebirch.tool.zone.widgetPassage[title];
      if (rules)
        maplebirch.tool.zone.widgetPassage[title] = rules.filter(rule => rule.srcmatch?.source !== npc_size_patch.srcmatch.source || !rule.to?.startsWith('$1<<case 5>><<deadwood-npc-size-five-'));
    }
    if (maplebirch.get('LifeSimulation')) {
      // DoLX 将换衣槽列表改名。扩展实际列表，后续穿衣与清除待穿状态仍走原生循环。
      if (data.passageDataItems.map.get('Widgets Wardrobe')?.content.includes('<<set _wardrobeEquipSlots to [')) {
        zone.widgetPassage['Widgets Wardrobe'] = zone.widgetPassage['Widgets Wardrobe'].map(rule =>
          rule.applybefore === '<<run _equip.push("handheld_left")>>\n' ? { ...rule, applybefore: '<<run _wardrobeEquipSlots.push("handheld_left")>>\n' } : rule
        );
      }
      // DoLX 已将书包分到 bag 槽，保留它的原生判断与暂存，不套用原版手持书包规则。
      const bookbags = [
        'Widgets Events Science',
        'Widgets Events English',
        'Widgets School Events',
        'History Classroom',
        'Science Classroom',
        'Gwylan Walk School Solo',
        'Gwylan Ocean Breeze',
        'School Passout Gang Rape'
      ];
      const handRule = (rule: (typeof maplebirch.tool.zone.widgetPassage)[string][number]) =>
        [rule.to, rule.applybefore, rule.applyafter].some(text => text?.includes('maplebirch.get("LifeSimulation").hands') || text?.includes('_deadwood_bookbag')) ||
        (rule.srcmatch?.source === '\\$?worn\\.handheld\\.type\\.includes\\("bookbag"\\)' && rule.to === '$worn.handheld.type.includes("bookbag")');
      for (const title of bookbags) {
        for (const group of [maplebirch.tool.zone.widgetPassage, maplebirch.tool.zone.locationPassage]) {
          if (group[title]) group[title] = group[title].filter(rule => !handRule(rule));
        }
      }
      // 雨伞能力已由手持视图统一处理，这里只修正 DoLX 额外的完整度检查与损耗。
      maplebirch.tool.zone.widgetPassage['Ambient Weather And Seasonal Event Widgets'] = [
        ...(maplebirch.tool.zone.widgetPassage['Ambient Weather And Seasonal Event Widgets'] ?? []).filter(rule => !handRule(rule)),
        { srcmatch: /\$worn\.handheld\.integrity/g, to: '(maplebirch.get("LifeSimulation").hands.item("rainproof") ?? $worn.handheld).integrity', expected: 3 }
      ];
    }
  }

  // 源码修改使用其他模组合并后的缓存，和上面的注入规则分别登记。
  maplebirch.once(':addon:beforePatch', () => patchSource(maplebirch));
}
