import Trinity from './Trinity';

export default class Breakthroughs {
  public static register(core: typeof maplebirch): void {
    const { widgetPassage } = core.tool.zone;
    Trinity.register(core);
    // DoLX 没有原版的设置名称函数。建档和外观作弊共用尺寸表，独立标签省去中文词尾的“的”。
    window.settingValueNameFromValue ??= (name, value) => (name === 'penissizemax' && typeof value === 'number' ? setup.penisSizes[value].toUpperFirst().replace(/的$/, '') : value);
    const mod = core.get('Breakthroughs')!;
    const ceiling = mod.normalCeiling.bind(mod);
    mod.normalCeiling = attribute => {
      const amount = ceiling(attribute);
      return attribute === 'willpower' || attribute === 'physique' || attribute === 'beauty' ? amount * (V.AMCTraits?.[attribute] ?? 1) : amount;
    };
    // DoLX 已有 NPC 第五档及对应的设置名称。
    widgetPassage['Widgets Settings'] = widgetPassage['Widgets Settings'].filter(rule => !rule.applyafter?.includes('_penisNames[5]'));
    for (const title of ['Widgets Combat Man-Combat', 'Widgets Ejaculation'])
      widgetPassage[title] = widgetPassage[title].filter(rule => !rule.applyafter?.includes('deadwood-reblooms-npc-size-five-'));
    const beauty = widgetPassage['Widgets Difficulty'].find(rule => rule.applyafter?.includes('traits.beauty'));
    if (beauty) beauty.srcmatchgroup = /\$attractiveness \+ \(_seductionSkill \* 5\)/g;
    const traits = widgetPassage.Traits.find(rule => rule.to?.includes('deadwood_reblooms_form'));
    if (traits) {
      // DoLX 已单列变身特质。就地更新动态名，保留 Feline Grace 等固定名和独有条目。
      traits.srcmatchgroup = /has: (?=\(?effectiveTransformationLevel\("(wolf|cat|cow|bird|fox|demon)"\) gte 6\)?,)/g;
      traits.expected = 7;
      core.tool.wrap('deadwood-reblooms-transformation-traits', () => {
        for (const group of T.traitLists) {
          for (const trait of group.traits) {
            if (!('deadwood_reblooms_form' in trait) || !trait.has || typeof trait.name !== 'function') continue;
            if (trait.deadwood_reblooms_form === 'demon') trait.text = core.t('deadwood-reblooms:breakthroughs:trait:demon:text');
            trait.name = trait.name().replace(/\s*\((?:male|female|♂|♀)\)$/, '') + '<<deadwood-reblooms-trait-sex>>';
          }
        }
      });
    }
    // 体能由 DoLX 按体型换算。基础值和最终值都要保留突破后的上限。
    const clamp = 'maplebirch.get("Breakthroughs").clamp("$1")';
    widgetPassage.Widgets = widgetPassage.Widgets.filter(rule => rule.to !== clamp);
    const limits = widgetPassage['Widgets Clamp'].find(rule => rule.to === clamp);
    if (limits) {
      limits.expected = 3;
      limits.to = '($Breakthroughs ? ' + clamp + ' : $&)';
    }
    core.tool.inject({
      widgetPassage: {
        Widgets: [
          {
            srcmatchgroup: /amcClamp\(\$xchange\.baseStats\.physique, \$xchange\.baseStats\.physiquesize, /g,
            to: 'amcClamp($xchange.baseStats.physique, $xchange.baseStats.physiquesize * ($Breakthroughs?.lock.physique ? 1.25 : 1), ',
            expected: 2
          }
        ],
        'Widgets Clamp': [{ srcmatchgroup: /amcClamp\(\$(beauty|willpower|physique), \$\w+, \$AMCTraits\.\1\)/g, to: '($Breakthroughs ? ' + clamp + ' : $&)', expected: 3 }]
      }
    });
    for (const rule of widgetPassage['Widgets Effects Man']) {
      if (rule.applybefore?.includes('traits.willpower') && rule.srcmatch?.source.includes('earSlime')) rule.expected = 18;
      if (rule.src === '<<set $vaginatarget to _n>>' && rule.applyafter?.includes('promiscuity-settle')) rule.src = '<<set $vaginadoubletarget to _j>>';
    }
    for (const rule of widgetPassage['Widgets Combat Man-Combat']) {
      if (!rule.to?.includes('doublePenetration.isPartner')) continue;
      if (rule.srcmatchgroup) rule.srcmatchgroup = /<<(?:hand_section _n|chest_section)>>/g;
      if (rule.srcmatch) rule.srcmatch = /<<namedNpcComments (namedNpcInSlot\(_n\) _n)>>/;
    }
    const demo = widgetPassage['Combat Demo Widgets'].find(rule => rule.src === '<<selectmodel "combatXrayPenis" "divXrayPenis">>');
    if (demo) demo.src = '<<selectmodel "combatXrayPenis">>';
    const check = widgetPassage['Widgets Effects Anus'].find(rule => rule.srcmatch?.source.includes('combatSkillCheck') && rule.to?.includes('traits.promiscuity'));
    if (check?.srcmatch) {
      check.srcmatch = new RegExp(check.srcmatch.source, 'g');
      check.expected = 2;
    }
  }
}
