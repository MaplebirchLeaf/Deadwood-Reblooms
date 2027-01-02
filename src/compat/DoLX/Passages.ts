export default class Passages {
  public static register(core: typeof maplebirch): void {
    const { widgetPassage, locationPassage } = core.tool.zone;
    // DoLX 扩展了外貌表，ModI18N 仍会按原版下标读取中文描述。按实际词条补齐，保留已有译名。
    if (core.modUtils.getModListNameNoAlias().includes('ModI18N')) {
      const descriptions = {
        slight: '瘦小的',
        lithe: '轻盈的',
        lean: '精瘦的',
        thin: '瘦削的',
        slender: '纤细的',
        lissome: '柔韧的',
        slim: '苗条的',
        taut: '紧实的',
        graceful: '优雅的',
        trim: '匀称的',
        mousy: '不起眼的',
        cute: '可爱的',
        fit: '健美的',
        petite: '娇小的',
        toned: '结实的',
        shapely: '身材姣好的',
        robust: '健壮的',
        plump: '丰满的',
        'wide-eyed': '大眼睛的',
        vulgar: '粗俗的',
        brutish: '粗野的',
        chubby: '胖乎乎的',
        heavyset: '壮实的',
        brawny: '魁梧的',
        'lesser demon': '低阶恶魔',
        muscular: '肌肉发达的',
        curvy: '身材曼妙的',
        plush: '丰腴的',
        voluptuous: '丰盈的',
        lush: '丰润的',
        lanky: '瘦高的',
        broad: '宽肩的',
        bulky: '高大的',
        rugged: '粗犷的',
        burly: '彪形的',
        demon: '恶魔'
      };
      core.tool.inject({
        widgetPassage: {
          'Widgets NPC Generation': [
            {
              src: '<<set $NPCList[_n].health to $NPCList[_n].healthmax>>',
              applyafter: '<<set $_desc_CN to $_desc.map((word, index) => $_desc_CN?.[index] ?? (' + JSON.stringify(descriptions) + ')[word] ?? word)>>',
              expected: 1
            }
          ]
        }
      });
    }
    const journal = widgetPassage['Widgets Journal']?.find(rule => rule.applybefore?.includes('_fishingLocations.pushUnique'));
    if (journal) journal.src = '<<set _fishRecordKeys to journalFishKeys()>>';
    if (core.get('Countryside')) {
      const { inventory } = core.get('Countryside')!;
      // DoLX 把原版饵鱼改成了沙丁鱼。沿用厨房替代食材，不合并鱼获、库存和订单。
      core.tool.onInit(() => {
        if (setup.foodstuff.baitfish.is_fishing_bait !== false) return;
        const recipe = setup.foodstuff.sardine_toast.recipe!;
        const alternatives = (recipe.ingredient_alternatives ??= {});
        const normal = (alternatives.normal ??= {});
        (normal.sardine ??= []).pushUnique('baitfish');
      });
      const game = window as typeof window & { baitUsable: (type: string) => boolean };
      // 罐装蚯蚓不在食材栏。能否上钩还要看鱼饵是否装在口袋里。
      inventory.canBait = type => game.baitUsable(type);
      const available = 'maplebirch.get("Countryside").inventory.available';
      core.tool.inject({
        widgetPassage: {
          // 阁楼存粮只显示订单外的余量。点击时重查，扣料仍由原版从总库存扣除。
          'Loft Cook Widgets': [
            { src: '$foodstuff[key].amount >= 1', to: available + '(key) >= 1', expected: 1 },
            { srcmatchgroup: /\$foodstuff\[_ing\]\.amount \|\| 0(?=\)\s*(?:>>|gte 1))/g, to: available + '(_ing)', expected: 2 }
          ],
          'Widgets Pocket': [
            { src: '<<set _packFoodKeys to pocketFoodList()>>', to: '<<set _packFoodKeys to pocketFoodList().filter(key => ' + available + '(key))>>', expected: 1 },
            { srcmatchgroup: /foodBatchCount\((_packKey|_rowSlot\.key)\)/g, to: available + '($1)', expected: 2 },
            { srcmatch: /<<if bloatedActive\(\)>>(?=[^<]*<span class="red">Keeps you bloated)/, applybefore: '<<if ' + available + '(_rowSlot.key)>>', expected: 1 },
            { srcmatch: /<<link "Take out">>(?=\s*<<run pocketSlotToggle\("food", _rowSlot.key\))/, applybefore: '<</if>>', expected: 1 }
          ],
          'Refrigerator Widgets': [
            { src: '<<set _available to pocketFoodList()>>', to: '<<set _available to pocketFoodList().filter(key => ' + available + '(key))>>', expected: 1 },
            { src: 'foodBatchCount(_key)', to: available + '(_key)', expected: 1 }
          ]
        }
      });
      widgetPassage['Fishing Bait Widgets'] = widgetPassage['Fishing Bait Widgets'].filter(rule => !rule.to?.includes('.inventory.available('));
      for (const rule of widgetPassage['Farmers Centre Widgets']) {
        if (rule.to === '_foodstuffItems[key].amount >= 250') {
          rule.srcmatch = /(?:V\.|\$)foodstuff\[key\]\?\.amount(?= >= factoryProduceMinimum)/g;
          rule.to = '_foodstuffItems[key]?.amount';
        } else if (rule.to === '_foodstuffItems[key].amount < 250') {
          rule.src = 'V.foodstuff[key].amount < factoryProduceMinimum';
          rule.to = '_foodstuffItems[key].amount < factoryProduceMinimum';
        }
      }
    }
    if (core.get('Equipment')) {
      // DoLX 单设 bag 槽，原有的书包判定、损坏与归还均按该槽进行。
      for (const name of ['Gwylan Ocean Breeze', 'School Passout Gang Rape']) locationPassage[name] = locationPassage[name].filter(rule => rule.to !== '_school_bag');
      for (const name of ['Widgets Events Science', 'Widgets Events English']) widgetPassage[name] = widgetPassage[name].filter(rule => !rule.to?.includes('$worn.handheld_left.name isnot "naked"'));
      widgetPassage['Widgets School Events'] = widgetPassage['Widgets School Events'].filter(rule => !rule.to?.includes('maplebirch.get("Equipment")'));
      const rain = widgetPassage['Ambient Weather And Seasonal Event Widgets'].find(rule => rule.to?.includes('.hands.describe("rainproof")'));
      if (rain) Object.assign(rain, { srcmatchgroup: /\$worn\.handheld\.integrity/g, to: '(maplebirch.get("Equipment").hands.item("rainproof") ?? $worn.handheld).integrity', expected: 3 });
    }
    if (core.get('Temple')) {
      for (const name of ['Temple Test', 'Sydney Temple Test 2']) {
        locationPassage[name] = locationPassage[name].filter(rule => !rule.to?.includes('.allowance.'));
        locationPassage[name].push(
          {
            srcmatch: /<<set _templeAllowance to [^\n]+>>\s*<<if effectiveTransformationLevel\("fallen"\)[^\n]+>>[\s\S]*?<<\/if>>/,
            to: '<<set _templeAllowance to maplebirch.get("Temple").allowance.due()>>',
            expected: 1
          },
          { srcmatchgroup: /<<money _templeAllowance "templeAllowance"/g, to: '<<money `maplebirch.get("Temple").allowance.settle()` "templeAllowance"', expected: 3 }
        );
      }
      const museum = widgetPassage['Widgets Museum'];
      const ivory = museum.find(rule => rule.src === '<<museumAntiqueStatus "antiqueivorynecklace" "talk">>');
      if (ivory) {
        widgetPassage['Widgets Museum'] = museum.filter(rule => rule !== ivory);
        core.tool.inject({ locationPassage: { 'Museum Sell Ivory Necklace': [ivory] } });
      }
      const struggle = widgetPassage['Widgets Struggle'].find(rule => rule.to?.includes('exorcism.damage'));
      if (struggle) {
        struggle.srcmatch = /<<set \$struggle\.enemy\[_i\]\.health -= 1>>/g;
        struggle.expected = 2;
      }
    }
    if (core.get('MoreTransformations')) {
      // 只有滑翔条件使用 hasWings，保留飞行训练和捷径的 hasFlightWings。
      for (const rules of [
        locationPassage['Commercial rooftops'],
        locationPassage['Bog Intro'],
        locationPassage['Meadow Tunnel'],
        widgetPassage['Moor Widgets'],
        widgetPassage['Widgets Stalk'],
        widgetPassage['Widgets Text'],
        widgetPassage.Traits
      ]) {
        for (const rule of rules) {
          if (!(rule.to ?? rule.applyafter)?.includes('transformation.vampire.level')) continue;
          delete rule.src;
          rule.srcmatchgroup = /Transformations\.hasWings\(\)/g;
          delete rule.applyafter;
          rule.to = '($& or $maplebirch.transformation.vampire.level gte 4)';
        }
      }
      for (const title of ['Widgets Home', 'Widgets Bird']) {
        const preen = widgetPassage[title].find(rule => rule.applyafter?.includes('raven.wings'));
        if (preen) preen.srcmatch = /Transformations\.(?:partActive\("bird", "wings"\)|hasFlightWings\(\))(?=>>\s*<<birdicon "preen_self">>)/;
      }
      const sleep = widgetPassage['Widgets Sleep'].find(rule => rule.to?.includes('_restStart'));
      if (sleep) sleep.srcmatchgroup = /<<set \$tiredness -= _sleepTirednessRecovery>>/;
      const oxygen = widgetPassage.Widgets.find(rule => rule.applyafter?.includes('deep_diver'));
      if (oxygen) oxygen.src = '$oxygen -= _waterActionTime * 7';
      for (const [name, hits] of [
        ['Widgets Combat Man-Combat', 95],
        ['Widgets Combat Beast', 12]
      ] as const) {
        for (const rule of widgetPassage[name]) {
          if (!rule.to?.includes('raven.armour') || !rule.srcmatchgroup) continue;
          rule.expected = rule.srcmatchgroup.source.includes('hitstat') ? hits : 6;
        }
      }
      const hooves = widgetPassage['Widgets Effects Man'].find(rule => rule.to?.includes('"hooves"'));
      if (hooves) hooves.expected = 6;
    }
    if (core.get('LifeSimulation')) {
      const strike = widgetPassage.Widgets.find(rule => rule.applyafter?.includes('symbiosis.strike'));
      if (strike) strike.src = "<<set _thedamage to (2 * _args[0] * (currentSkillValue('physique') / 4000))>>";
      for (const title of ['Pussy Inspection Flaunt No Pussy', 'Pussy Inspection Forced Defiant']) {
        for (const rule of locationPassage[title])
          if (rule.src?.includes('clothesIndex') && rule.applybefore?.includes('inspection-posture'))
            rule.src = rule.src.replace("setup.clothes.lower[clothesIndex('lower', $worn.lower)]", 'wornSetupClothes("lower")');
      }
      const expose = locationPassage['Penis Inspection Expose'].find(rule => rule.to?.includes('inspection-posture "stand"'));
      if (expose) expose.expected = 5;
      const stand = locationPassage['Penis Inspection Flaunt No Penis'].find(rule => rule.to?.includes('inspection-posture "stand"'));
      if (stand) stand.srcmatch = /You <<= wornSetupClothes\("lower"\)\.skirt\? [^\r\n]+?>>, /;
      for (const title of ['Pussy Inspection Forced', 'Pussy Inspection Forced Defiant']) {
        for (const rule of locationPassage[title])
          if (rule.srcmatch && /readjust|expecting/.test(rule.srcmatch.source)) {
            rule.srcmatch = new RegExp(rule.srcmatch.source, 'g');
            rule.expected = 2;
          }
      }
      const science = widgetPassage.Widgets.find(rule => rule.to?.includes('grades.level("science")'));
      if (science) science.expected = 1;
      for (const rule of widgetPassage['Widgets School']) {
        if (rule.applyafter?.includes('.dressCode.allowsNudity')) rule.srcmatchgroup = /\$exposed lte 0(?= and !schoolSuspended\(\)>>)/;
        if (rule.to?.includes('grades.level("$2")')) {
          rule.srcmatch = /<<elseif \$(science|maths|english|history)trait gte 5>>/g;
          rule.to = '<<elseif maplebirch.get("LifeSimulation").school.grades.level("$1") gte 5>>';
        }
      }
    }
    // DoLX 先把语文修正存进 _speechTrait。S 级和渡鸦的效果都使用这个局部值。
    for (const rule of widgetPassage['Widgets Effects Man'] ?? []) {
      for (const key of ['srcmatch', 'srcmatchgroup'] as const) {
        const regex = rule[key];
        if (!regex?.source.includes('\\$englishtrait')) continue;
        rule[key] = new RegExp(regex.source.replaceAll('\\$englishtrait', '_speechTrait'), regex.flags);
        if (rule.to) rule.to = rule.to.replaceAll('$englishtrait', '_speechTrait');
      }
    }
    const cheats = locationPassage.StoryCaption?.find(rule => rule.src === ' and $cheatsEnabled is true' && rule.to === '');
    if (cheats) {
      delete cheats.src;
      cheats.srcmatchgroup = / and \$cheatsEnabled is true/g;
      cheats.expected = 2;
    }
  }
}
