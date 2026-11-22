import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Breakthroughs(core: MaplebirchCore): void {
  if (!core.get('Breakthroughs')) return;

  const { widgetPassage } = core.tool.zone;
  // DoLX 按生效等级展示恶魔特质，保留原文并追加新增效果。
  if (widgetPassage.Traits) {
    widgetPassage.Traits = widgetPassage.Traits.map(rule =>
      rule.to === '$1maplebirch.t("deadwood-reblooms:Breakthroughs:divineTransformations:trait:demon:text"),'
        ? {
            ...rule,
            srcmatch: /(has: effectiveTransformationLevel\("demon"\) gte 6,\s*text: )([^\r\n]+),/,
            to: '$1$2 + " " + maplebirch.t("deadwood-reblooms:Breakthroughs:divineTransformations:trait:demon:bonus"),'
          }
        : rule
    );
  }
  // AMC 公式在源码阶段接入，这里移除与之重复的原版规则。
  const attributes = ['beauty', 'physique', 'willpower'];
  const anchors: Record<string, string[]> = {
    'Widgets Clamp': attributes.map(stat => `Math\\.clamp\\(\\$${stat},`),
    Widgets: ['Math\\.clamp\\(\\$physique,'],
    Cheats: attributes.map(stat => `\\$${stat} "${stat}"`),
    'Widgets Difficulty': ['currentSkillValue\\("seductionskill"\\)']
  };
  for (const [title, patterns] of Object.entries(anchors)) {
    if (widgetPassage[title]) {
      widgetPassage[title] = widgetPassage[title].filter(
        rule =>
          !(rule.to ?? rule.applyafter ?? rule.applybefore ?? '').includes('maplebirch.get("Breakthroughs")') ||
          !patterns.some(pattern => (rule.srcmatch?.source ?? rule.srcmatchgroup?.source ?? '').includes(pattern))
      );
    }
  }
}
