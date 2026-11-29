export default function Wraith(core: typeof maplebirch): void {
  const { tool } = core;

  // 归还、拾取和购买共用原版古董状态，停用模块后仍能处理存档中的项链。
  tool.inject({
    locationPassage: {
      'Lake Shore': [
        {
          // 原版已排除昏倒、追逐、随机遭遇、温特来访与耳史莱姆命令，才进入岸边普通菜单。
          src: '<<lakereturnjourney>>',
          applyafter: '<<deadwood-reblooms-wraith-visit-link>>',
          expected: 1
        }
      ],
      'Lake Ruin Plinth': [
        {
          // 从奎恩处盗回过的项链不再计入待售古董，再次取回也不能恢复售价。
          src: '<<set $antiquemoney += 2000>>',
          to: '<<if !$Temple?.necklace?.reclaimed>><<set $antiquemoney += 2000>><</if>>',
          expected: 1
        },
        {
          // 再次拿走只记录历史，随后原版 Lake Ruin Ivory 会将痴迷重新设为20。
          src: '<<set $necklaceThief to "player">>',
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
          // 同时接受处理后的条件，重复注入不再叠加判断。
          srcmatch:
            /(?:\$museumAntiques\.antiques\.antiqueivorynecklace isnot "found"|\["talk", "museum"\]\.includes\(\$museumAntiques\.antiques\.antiqueivorynecklace\)) and \$necklaceThief is "player"/,
          to: '["talk", "museum"].includes($museumAntiques.antiques.antiqueivorynecklace) and $necklaceThief is "player"',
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
          // 潜水队仍可取得放回的项链，不把潜水队的行为计作PC再次盗取。
          src: '<<set $necklaceThief to "diver">>',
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
          // 只在仍持有实物时结算原版交接、报酬与馆藏；一次匹配完整结算，避免留下半个条件块。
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
      // 原版按衣物目录判断能否出售；真品与森林商店售卖的复制品共用目录。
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
          // 原版这一段总是假定展示盒里有项链，这里只包裹该段，不改电脑任务。
          src: '<<if $necklaceThief is "player">>',
          applybefore: '<<if !["talk", "museum"].includes($museumAntiques?.antiques?.antiqueivorynecklace)>><<deadwood-reblooms-ivory-necklace-quinn-empty>><<else>>',
          expected: 1
        },
        {
          srcmatchgroup: /(<<\/if>>\s*[^<]*<br><br>)/,
          applyafter: '<</if>>',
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
      ],
      // 只在格威岚的正常店内菜单出现，不越过追逐、礼物或离场分支。
      'Gwylan Widgets': [
        { src: '<<gwylanOptionsClothing>>', applyafter: '<<deadwood-reblooms-ivory-necklace-gwylan-link>><<deadwood-reblooms-wraith-return-talk-link "Gwylan">>', expected: 1 },
        {
          // 原版按套装名推导段落；只有本模块的项链导向自有命名空间。
          src: '<<set _incomingPassageText to toTitleCase(_value.replace(/_/g," "))>>',
          applyafter: '<<set _clothes_talk_passage to _value is "ivory_necklace" ? "Deadwood Reblooms Gwylan Talk Clothes Ivory Necklace" : "Gwylan Talk Clothes " + _incomingPassageText>>',
          expected: 1
        },
        { srcmatchgroup: /\|`Gwylan Talk Clothes `\+ _incomingPassageText\]\]/g, to: '|_clothes_talk_passage]]', expected: 2 }
      ],
      'Widgets Robin': [{ src: '<<robinbully>>', applybefore: '<<deadwood-reblooms-wraith-return-talk-link "Robin">>', expected: 1 }],
      'Widgets Sydney': [{ src: '<<widget "sydneyOptionsTalk">>', applyafter: '<<deadwood-reblooms-wraith-return-talk-link "Sydney">>', expected: 1 }]
    }
  });

  tool.onInit('deadwood-reblooms-ivory-necklace-stock');
  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-ivory-necklace-recovery-link', passage: 'Town Hall Wait' },
    { widget: 'deadwood-reblooms-wraith-return-rest-link', passage: 'Bed' },
    { widget: 'deadwood-reblooms-wraith-return-home-link', passage: ['Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Bedroom'] }
  );
  tool.addTo('Header', 'deadwood-reblooms-ivory-necklace-history', 'deadwood-reblooms-wraith-return-dream-cleanup');
}
