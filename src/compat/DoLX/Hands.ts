import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Hands(core: MaplebirchCore, wardrobe?: string): void {
  const { widgetPassage, locationPassage } = core.tool.zone;
  // 扩展 DoLX 使用的换衣槽列表，衣物穿戴和清理仍走原版循环。
  if (wardrobe?.includes('<<set _wardrobeEquipSlots to [')) {
    widgetPassage['Widgets Wardrobe'] = widgetPassage['Widgets Wardrobe'].map(rule =>
      rule.applybefore === '<<run _equip.push("handheld_left")>>\n' ? { ...rule, applybefore: '<<run _wardrobeEquipSlots.push("handheld_left")>>\n' } : rule
    );
  }
  // DoLX 的书包使用独立 bag 槽，保留其判断和暂存流程。
  const passages = [
    'Widgets Events Science',
    'Widgets Events English',
    'Widgets School Events',
    'History Classroom',
    'Science Classroom',
    'Gwylan Walk School Solo',
    'Gwylan Ocean Breeze',
    'School Passout Gang Rape'
  ];
  const isHandheld = (rule: (typeof widgetPassage)[string][number]) =>
    [rule.to, rule.applybefore, rule.applyafter].some(text => text?.includes('maplebirch.get("LifeSimulation").hands') || text?.includes('_deadwood_bookbag')) ||
    (rule.srcmatch?.source === '\\$?worn\\.handheld\\.type\\.includes\\("bookbag"\\)' && rule.to === '$worn.handheld.type.includes("bookbag")');
  for (const title of passages) {
    for (const group of [widgetPassage, locationPassage]) {
      if (group[title]) group[title] = group[title].filter(rule => !isHandheld(rule));
    }
  }
  // DoLX 的额外损耗应作用于实际挡雨的手持物。
  widgetPassage['Ambient Weather And Seasonal Event Widgets'] = [
    ...(widgetPassage['Ambient Weather And Seasonal Event Widgets'] ?? []).filter(rule => !isHandheld(rule)),
    { srcmatch: /\$worn\.handheld\.integrity/g, to: '(maplebirch.get("LifeSimulation").hands.item("rainproof") ?? $worn.handheld).integrity', expected: 3 }
  ];
}
