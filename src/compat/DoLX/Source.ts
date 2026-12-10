import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import Robin from './Robin';
import { privateRoomsRule } from './PrivateRooms';

type Rule = [RegExp, string];

export default function Source(maplebirch: MaplebirchCore): void {
  const manager = maplebirch.services.addonPlugin;
  const previous = manager.SC2DataManager.getSC2DataInfoAfterPatch();
  if (!previous.scriptFileItems.getByNameWithOrWithoutPath('xchange.js')) return;
  const data = previous.cloneSC2DataInfo();
  const cafeDay = /if \(typeof robinCafeDayPassed === "function"\) robinCafeDayPassed\(\);/;
  const cafeRota = cafeDay.test(data.scriptFileItems.getByNameWithOrWithoutPath('time.js')?.content ?? '');
  Robin(maplebirch, cafeRota);
  const floor = (stat: string) => `maplebirch.get('Breakthroughs')?.minimum('${stat}') ?? 0`;
  const max = (stat: string, original: string) => {
    const ceiling = `(maplebirch.get('Breakthroughs') && V.Breakthroughs?.lock?.${stat} ? Math.floor(${original} * 1.25) : ${original})`;
    return stat === 'beauty' ? `(maplebirch.get('Breakthroughs')?.divineTransformations.beautyCeiling(${ceiling}) ?? ${ceiling})` : ceiling;
  };
  const baseFloor = `(() => {
      const state = V.xchange;
      const pct = typeof state.physiqueChangePercent === 'number' ? state.physiqueChangePercent / 100 : 1;
      const factor = V.physiquesize / state.baseStats.physiquesize * (V.player.gender !== V.player.sex ? pct : 1);
      return Number.isFinite(factor) && factor > 0 ? Math.ceil((${floor('physique')}) / factor) : 0;
    })()`;
  const rules: Record<string, Rule[]> = {
    'autism-spectrum.js': [privateRoomsRule],
    'time.js': [
      [
        /if \(V\.robinpaid === 1\) \{\n\t\t\tV\.robinPayout = 0;/,
        "if (V.robinpaid === 1 || (maplebirch.get('Romance')?.robin && (V.Romance?.robin?.bailey_defeated || V.Romance?.robin?.asylum?.status === 'admitted'))) {\n\t\t\tV.robinPayout = 0;"
      ],
      [
        /if \(ensureRobinStand\(\)\.selfSufficient === 1\) \{/,
        "if (ensureRobinStand().selfSufficient === 1 && !(maplebirch.get('Romance')?.robin && (V.Romance?.robin?.bailey_defeated || V.Romance?.robin?.asylum?.status === 'admitted'))) {"
      ],
      [/V\.robinmoney <= 0 && V\.robindebt >= 0/, "(maplebirch.get('Romance')?.robin ? V.robinmoney < 0 : V.robinmoney <= 0) && V.robindebt >= 0"],
      [
        /if \(V\.robinpaid !== 1 && V\.robindebt >= V\.robindebtlimit/,
        "if (!(maplebirch.get('Romance')?.robin && (V.Romance?.robin?.bailey_defeated || V.Romance?.robin?.asylum?.status === 'admitted')) && V.robinpaid !== 1 && V.robindebt >= V.robindebtlimit"
      ],
      [/V\.robinmoney \+= robinStandWeeklyTick\(\);/, "if (!(maplebirch.get('Romance')?.robin && V.Romance?.robin?.asylum?.status === 'admitted')) V.robinmoney += robinStandWeeklyTick();"],
      [
        /const rentPaused = inRentPausedBadEnd\(\);/,
        "const rentPaused = inRentPausedBadEnd() || (maplebirch.get('Romance')?.robin && V.Romance?.robin?.bailey_defeated) || maplebirch.get('Finance')?.orphanage.pcFree;"
      ],
      [/if \(V\.sydney_templeWork === "garden"\) \{/, `if (V.sydney_templeWork === "garden" && (maplebirch.get('Romance')?.sydney.canMaintain ?? true)) {`],
      [/else if \(V\.sydney_templeWork === "quarters"\) \{/, `else if (V.sydney_templeWork === "quarters" && (maplebirch.get('Romance')?.sydney.canMaintain ?? true)) {`],
      [
        /V\.xchange\.baseStats\.physique -= decay;/,
        `V.xchange.baseStats.physique = (${floor('physique')}) > 0 ? Math.max(${baseFloor}, V.xchange.baseStats.physique - decay) : V.xchange.baseStats.physique - decay;`
      ]
    ],
    'stat-changes.js': [
      [
        /amcClamp\(\(V\.beauty \|\| 0\) \+ getBeautyBoost\(\), V\.beautymax \|\| 1000, V\.AMCTraits\?\.beauty \|\| 1, V\.beauty \|\| 0\)/,
        `amcClamp((V.beauty || 0) + getBeautyBoost(), ${max('beauty', 'V.beautymax')} || 1000, V.AMCTraits?.beauty || 1, V.beauty || 0)`
      ],
      [
        /V\.willpower = amcClamp\(V\.willpower \+ amount \* 2, V\.willpowermax, V\.AMCTraits\.willpower, V\.willpower\);/,
        `V.willpower = Math.max(${floor('willpower')}, amcClamp(V.willpower + amount * 2, ${max('willpower', 'V.willpowermax')}, V.AMCTraits.willpower, V.willpower));`
      ],
      [/const maxValue = \(type === "beauty" \? V\.beautymax : V\[type \+ "max"\]\) \|\| 1000;/, `const maxValue = (type === "beauty" ? ${max('beauty', 'V.beautymax')} : V[type + "max"]) || 1000;`],
      [
        /V\[type\] = amcClamp\(V\[type\] \+ amount \* \(V\.statGainMult \/ 100\), maxValue, maxMultiplier, V\[type\]\);/,
        "V[type] = Math.max(type === 'beauty' ? (maplebirch.get('Breakthroughs')?.minimum('beauty') ?? 0) : 0, amcClamp(V[type] + amount * (V.statGainMult / 100), maxValue, maxMultiplier, V[type]));"
      ]
    ],
    'xchange.js': [
      [/V\.physique = amcClamp\(/, `if ((${floor('physique')}) > 0) V.xchange.baseStats.physique = Math.max(V.xchange.baseStats.physique, ${baseFloor});\n V.physique = amcClamp(`],
      [/\n\t\tV\.physiquesize,\n\t\tNumber\(V\.AMCTraits\?\.physique\) \|\| 1/, `\n\t\t${max('physique', 'V.physiquesize')},\n\t\tNumber(V.AMCTraits?.physique) || 1`]
    ]
  };
  if (cafeRota && maplebirch.get('Romance')) {
    rules['system-robin.js'] = [
      [/function robinCafeShiftNow\(\) \{/, "$&\n\tif (maplebirch.get('Romance')?.robin.schedule.cafeBlocked) return false;"],
      [/if \(!Time\.isSchoolDay\(Time\.yesterday\)\) return;/, "if (!Time.isSchoolDay(Time.yesterday) || maplebirch.get('Romance')?.robin.schedule.cafePayoutBlocked) return;"]
    ];
    rules['time.js'].push([
      cafeDay,
      `if (typeof robinCafeDayPassed === "function") {
        const schedule = maplebirch.get('Romance')?.robin.schedule;
        if (schedule) schedule.rollover(robinCafeDayPassed);
        else robinCafeDayPassed();
      }`
    ]);
  }
  // 原生搜索在分页前筛选，只补目录中的中文名，共用原有控件与手提包筛选。
  if (data.scriptFileItems.getByNameWithOrWithoutPath('x_wardrobes.js')?.content.includes('function wardrobeItemMatches(item)')) {
    rules['x_wardrobes.js'] = [[/\[item\.name, item\.colour, item\.pattern\]/, '[item.name, setup.clothes[item.slot]?.[clothesIndex(item.slot, item)]?.cn_name_cap, item.colour, item.pattern]']];
  }
  if (maplebirch.get('Finance')) {
    // 来宾走普通房租结算，沿用 DoLX 的罗宾优先事件。收养停付仍保留原生判断。
    const guest = 'maplebirch.get("Finance")?.company.avery.state.mansion_guest';
    rules['time.js'].push([
      /(if \()(V\.avery_mansion\.rage\.assess >= 9 \|\| V\.avery_mansion\.days_absent >= 2\) \{\s*V\.rentTime--;\s*wikifier\("thuganger", "passive"\);\s*if \(V\.baileyDeposit >= V\.rentMoney \+ \(V\.babyRent \|\| 0\))\) \{/,
      `$1${guest} || $2 && (!${guest} || !robinStandSelfSufficiencyReady())) {`
    ]);
  }
  if (maplebirch.get('Breakthroughs')) {
    // DoLX 生成和还原身体时使用自己的绝对上限，只扩展 PC 的这一项。
    rules['koztools.js'] = [
      [/repairBounds\("penissizemin", "penissizemax", 0, 6\);/, 'repairBounds("penissizemin", "penissizemax", 0, 7);'],
      [/penis: \{ absMax: 6,/, 'penis: { absMax: 7,']
    ];
    rules['save.js'] = [
      [/(penissize(?:min|max):\s*\{\s*min: 0,\s*max:) 6/g, '$1 7'],
      [/(penissize(?:min|max):\s*\{[\s\S]*?textMap:\s*\{)/g, '$& 7: lanSwitch("Gargantuan", "骇人"),']
    ];
  }
  for (const [name, replacements] of Object.entries(rules)) {
    const file = data.scriptFileItems.getByNameWithOrWithoutPath(name);
    if (!file) continue;
    file.content = manager.replace(file.content, replacements, `Deadwood DoLX: ${name}`);
  }

  // 接入 DoLX 的 AMC 公式与缓存后的诱惑评分，保留特质倍率和作弊控件回调。
  const passageRules: Record<string, Rule[]> = {
    // DoLX 的称号使用块函数，统一普通返回值与旧版双性后缀，保留异装称谓。
    Traits: [
      [
        /return "((?:Wolf|Cat|Bird)(?:boy|girl|kin)|(?:Bunny|Bear) (?:boy|girl)|(?:Bunny|Bear)kin|Bull|Cow|Bovine|Foxboy|Foxkin|Vixen|Harpy|Incubus|Succubus|Demon)(?: \((?:female|male)\))?"(?: \+ \(V\.player\.sex is "h" \? "<<lanSwitch ' \(⚥\)' '\(⚥\)'>>" : ""\))?;/g,
        'return "$1<<deadwood-reblooms-trait-sex>>";'
      ],
      [/return "((?:Incubus|Succubus) \(" \+ transGenderLabel \+ "\))";/g, 'return "$1<<deadwood-reblooms-trait-sex>>";']
    ]
  };
  if (maplebirch.get('Breakthroughs')) {
    Object.assign(passageRules, {
      Cheats: [
        [
          /amcDisplayCap\(\$beauty, 10000, \$AMCTraits\.beauty\)/,
          'Math.max($&, maplebirch.get("Breakthroughs").divineTransformations.beautyCeiling($Breakthroughs.lock.beauty ? maplebirch.get("Breakthroughs").ceiling("beauty") : maplebirch.get("Breakthroughs").normalCeiling("beauty")))'
        ],
        [/amcDisplayCap\(\$physique, \$physiquesize, \$AMCTraits\.physique\)/, 'Math.max($&, $Breakthroughs.lock.physique ? maplebirch.get("Breakthroughs").ceiling("physique") : 0)'],
        [/amcDisplayCap\(\$willpower, 1000, \$AMCTraits\.willpower\)/, 'Math.max($&, $Breakthroughs.lock.willpower ? maplebirch.get("Breakthroughs").ceiling("willpower") : 0)']
      ],
      'Widgets Clamp': [
        [
          /amcClamp\(\$beauty, \$beautymax, \$AMCTraits\.beauty\)/,
          'Math.max(maplebirch.get("Breakthroughs").minimum("beauty"), amcClamp($beauty, maplebirch.get("Breakthroughs").divineTransformations.beautyCeiling($beautymax * ($Breakthroughs.lock.beauty ? 1.25 : 1)), $AMCTraits.beauty))'
        ],
        [
          /amcClamp\(\$physique, \$physiquesize, \$AMCTraits\.physique\)/,
          'Math.max(maplebirch.get("Breakthroughs").minimum("physique"), amcClamp($physique, $physiquesize * ($Breakthroughs.lock.physique ? 1.25 : 1), $AMCTraits.physique))'
        ],
        [
          /amcClamp\(\$willpower, \$willpowermax, \$AMCTraits\.willpower\)/,
          'Math.max(maplebirch.get("Breakthroughs").minimum("willpower"), amcClamp($willpower, $willpowermax * ($Breakthroughs.lock.willpower ? 1.25 : 1), $AMCTraits.willpower))'
        ]
      ],
      Widgets: [
        [
          /amcClamp\(\$xchange\.baseStats\.physique, \$xchange\.baseStats\.physiquesize, \$AMCTraits\.physique(, _amcPrev)?\)/g,
          'amcClamp($xchange.baseStats.physique, $xchange.baseStats.physiquesize * ($Breakthroughs.lock.physique ? 1.25 : 1), $AMCTraits.physique$1)'
        ]
      ],
      'Widgets Difficulty': [[/\$attractiveness \+ \(_seductionSkill \* 5\)/g, '$& + maplebirch.get("Breakthroughs").beauty.seductionBonus']]
    } satisfies Record<string, Rule[]>);
    passageRules['Widgets Settings'] = [
      [
        /"\$xchange\.bodyPenisSizeMin" "\$xchange\.bodyPenisSizeMax" \$xchange\.bodyPenisSizeMin \$xchange\.bodyPenisSizeMax 0 6 1/,
        '"$xchange.bodyPenisSizeMin" "$xchange.bodyPenisSizeMax" $xchange.bodyPenisSizeMin $xchange.bodyPenisSizeMax 0 7 1'
      ],
      [
        /<<rangeslider "\$xchange\.bodyPenisSizeMin" "\$xchange\.bodyPenisSizeMax" \$xchange\.bodyPenisSizeMin \$xchange\.bodyPenisSizeMax 0 7 1[\s\S]*?var name = \[[^\]\n]+\];/,
        '$&name.push(lanSwitch("Gargantuan", "骇人"));'
      ]
    ];
  }
  if (maplebirch.get('MoreTransformations')) {
    (passageRules.Widgets ??= []).push([
      /<<set \$oxygen -= _waterActionTime \* 7>>/,
      '<<set $oxygen -= _waterActionTime * 7 * ($transformationParts.traits.deep_diver && isPartEnabled($transformationParts.traits.deep_diver) ? 0.25 : 1)>>'
    ]);
  }
  for (const [title, replacements] of Object.entries(passageRules)) {
    const passage = data.passageDataItems.map.get(title);
    if (passage) passage.content = manager.replace(passage.content, replacements, `Deadwood DoLX: ${title}`);
  }
  data.passageDataItems.back2Array();
  manager.modUtils.replaceFollowSC2DataInfo(data, previous);
}
