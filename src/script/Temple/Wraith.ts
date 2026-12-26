export default function Wraith(core: typeof maplebirch): void {
  const { tool } = core;

  // 归还、拾取和购买共用原版 0.5.14.x 古董状态（$antiqueMoney / $ivoryWraith.necklace.takenBy）。
  tool.inject({
    locationPassage: {
      'Lake Ruin Plinth': [
        {
          // 从奎恩处盗回过的项链不再计入待售古董，再次取回也不能恢复售价。
          src: '<<set $antiqueMoney += 2000>>',
          to: '<<if !$Temple?.necklace?.reclaimed>><<set $antiqueMoney += 2000>><</if>>',
          expected: 1
        },
        {
          // 再次拿走只记录历史，随后原版 Lake Ruin Ivory 会将痴迷重新设为 20。
          src: '<<set $ivoryWraith.necklace.takenBy to "pc">>',
          applyafter: '<<deadwood-reblooms-wraith-necklace-retake>><<deadwood-reblooms-ivory-necklace-clothes "give">>',
          expected: 1
        },
        { src: '<<if _leave>>', applyafter: '<<deadwood-reblooms-ivory-necklace-link>>', expected: 1 }
      ],
      'Lake Ruin Ivory': [
        {
          srcmatch: /<<else>>(?=[^<]*<<\/if>>\s*<br><br>\s*<<link)/,
          to: '<<elseif $Temple?.necklace?.reclaimed>><<lanSwitch "You can see your reflection in the blue gemstones. The museum will not pay for the necklace twice." "你可以在蓝色宝石中看到自己的倒影。博物馆不会再为这条项链付一次钱。">><<else>>',
          expected: 1
        }
      ],
      'Town Hall Projects Diving 2': [
        {
          // 只有已交给奎恩的项链才在展示盒中，保留其它模组使用的人物尾部锚点。
          src: '$museumAntiques.antiques.antiqueivorynecklace isnot "found"',
          to: '["talk", "museum"].includes($museumAntiques.antiques.antiqueivorynecklace)',
          expected: 1
        },
        { src: '<<effects>>', applyafter: '<<deadwood-reblooms-ivory-necklace-learn "quinn">>', expected: 1 }
      ],
      'Town Hall Projects Diving Buy': [
        {
          src: '<<if $museumAntiques.antiques.antiqueivorynecklace is "found">>',
          to: '<<if !$Temple?.necklace?.reclaimed and $museumAntiques.antiques.antiqueivorynecklace is "found">>',
          expected: 1
        },
        {
          // 潜水队仍可取得放回的项链，不把潜水队的行为计作 PC 再次盗取。
          src: '<<set $ivoryWraith.necklace.takenBy to "diver">>',
          applyafter: '<<deadwood-reblooms-ivory-necklace-learn "quinn">>',
          expected: 1
        },
        {
          // 保留 else 与人物代词的连续锚点，只判断其后的展示盒描述，共用原版离场出口。
          srcmatch: /(<<else>>\s*<<He>>)([^\r\n]*\s*<br><br>)/,
          to: '$1<<if !["talk", "museum"].includes($museumAntiques?.antiques?.antiqueivorynecklace)>><<deadwood-reblooms-ivory-necklace-quinn-empty true>><<else>><<deadwood-reblooms-ivory-necklace-learn "quinn">>$2<</if>>',
          expected: 1
        }
      ],
      'Town Hall Projects Diving Necklace': [
        {
          src: '<<effects>>',
          applybefore: '<<if $Temple?.necklace?.reclaimed>><<deadwood-reblooms-ivory-necklace-resale-stop>><<exit>><</if>>',
          expected: 1
        },
        {
          // 只在仍持有实物时结算原版交接、报酬与馆藏，一次匹配完整结算，避免留下半个条件块。
          srcmatch: /<<museumAntiqueStatus "antiqueivorynecklace" "museum">>([\s\S]*?<<money 600000 "townProject">>)/,
          to: '<<if $museumAntiques.antiques.antiqueivorynecklace is "found">><<museumAntiqueStatus "antiqueivorynecklace" "talk">><<museumAntiqueStatus "antiqueivorynecklace" "museum">><<deadwood-reblooms-ivory-necklace-learn "quinn">>$1<</if>>',
          expected: 1
        }
      ],
      Museum: [
        {
          src: '<<if $museumAntiques.antiques.antiqueivorynecklace is "found">>',
          to: '<<if !$Temple?.necklace?.reclaimed and $museumAntiques.antiques.antiqueivorynecklace is "found">>',
          expected: 1
        }
      ],
      'Museum Immaculate Ivory Necklace': [
        {
          src: '<<effects>>',
          applyafter: '<<deadwood-reblooms-ivory-necklace-learn "quinn">>',
          expected: 1
        }
      ],
      // 原版按衣物目录判断能否出售，真品与森林商店售卖的复制品共用目录。
      'Wardrobe Sale Crate': [{ src: '.shop.length is 0>>', to: '.shop.length is 0 or _items[_i].ivorySource is "relic">>', expected: 1 }],
      'Wardrobe Sale Crate Result': [{ src: '.shop.length is 0>>', to: '.shop.length is 0 or $wardrobe[_equip[_eIndex]][_iIndex].ivorySource is "relic">>', expected: 1 }],
      'Wardrobe Repair Crate Result': [
        {
          // 原版维修已保留白名单里的实例字段，补入来源即可区分遗物与商店饰品。
          src: '...T.itemStatsIdentifierKeys,',
          applyafter: '\n\t"ivorySource",',
          expected: 1
        }
      ],
      'Town Hall Computer 2': [
        { src: '<<effects>>', applyafter: '<<deadwood-reblooms-ivory-necklace-learn "quinn">>', expected: 1 },
        {
          // 展示盒段落一次替换，避免汉化排版变化时只插入条件开头。
          srcmatch: /<<if \$ivoryWraith\.necklace\.takenBy is ["']pc["']>>(?:(?!<<\/?if\b)[\s\S])*<<\/if>>\s*[^\r\n]*\s*<br\s*\/?>\s*<br\s*\/?>/,
          to: '<<if !["talk", "museum"].includes($museumAntiques?.antiques?.antiqueivorynecklace)>><<deadwood-reblooms-ivory-necklace-quinn-empty>><<else>>$&<</if>>',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      MuseumAntiques: [
        {
          // 所有权实际变更后同步唯一实物，博物馆与奎恩出售、归还和失窃共用原版结算。
          src: '<<set $museumAntiques.antiques[_args[0]] to _args[1]>>',
          applyafter: '<<if _args[0] is "antiqueivorynecklace" and _args[1] isnot "found">><<deadwood-reblooms-ivory-necklace-clothes "clear">><</if>>',
          expected: 1
        }
      ],
      'Widgets Museum': [
        {
          src: '<<museumAntiqueStatus "antiqueivorynecklace" "talk">>',
          to: '<<if !$Temple?.necklace?.reclaimed>><<museumAntiqueStatus "antiqueivorynecklace" "talk">><</if>>',
          expected: 1
        },
        {
          src: '<<if $museumAntiques.antiques[_labelM] is "talk">>',
          to: '<<if $museumAntiques.antiques[_labelM] is "talk" and !(_labelM is "antiqueivorynecklace" and $Temple?.necklace?.reclaimed)>>',
          expected: 1
        }
      ]
    }
  });

  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-ivory-necklace-recovery-link', passage: 'Town Hall Wait' });
}
