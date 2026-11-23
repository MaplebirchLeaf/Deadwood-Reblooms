export default function Meals(maplebirch: typeof window.maplebirch): void {
  const resolve = maplebirch.get('Resolve');
  maplebirch.tool.onInit(() => resolve?.meals.init());
  maplebirch.tool.inject({
    widgetPassage: {
      'School Vending Machine Widget': [
        {
          srcmatch:
            /<<link \[\[(?:Run for the school halls|Go to your history lesson \(0:01\)|Follow Kylar to the courtyard \(0:03\)|Go to the library \(0:02\)|Stay in the canteen)\|[^\]\n]+\]\]>>(?=<<endevent>>)/g,
          applyafter: '<<if _resolve_school_meal>><<deadwood-reblooms-resolve-lunch>><</if>>',
          expected: 5
        }
      ],
      'Cafe Exhibitionism Legs Part Widgets': [
        {
          src: '<<widget "CafeExhibitionismLegsPartNormalTerminate">>\n\t<<link [[Next|Ocean Breeze]]>>',
          applyafter: '<<deadwood-reblooms-resolve-cafe-meal $phase>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      Canteen: [
        {
          // 有独立用餐耗时的同伴午餐仍沿用原版选择，普通午餐等原版事件结果。
          srcmatch: /\|Canteen (?:Lunch (?:Robin(?: CD 1)?|Kylar|Sydney)|Robin Whitney)\]\]>>[^\n]*?<<pass (?:10|15|20)>>[^\n]*?<<set \$daily\.school\.lunchEaten to 1>>/g,
          applyafter: '<<deadwood-reblooms-resolve-lunch>>',
          expected: 6
        },
        { srcmatch: /\|Canteen Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-resolve-meal-portion "milkshake">>', expected: 1 }
      ],
      'Canteen Lunch': [
        {
          // 只有原版叙事确认进餐的普通分支，才在离席链接里结算。
          srcmatch: /<<addinlineevent "(?:canteen_[156]|canteen_kylar_gaze)">>(?:(?!<<\/addinlineevent>>)[\s\S])*?(?=<<canteenlunchoptions>>)/g,
          applyafter: '<<set _resolve_school_meal to true>>',
          expected: 4
        }
      ],
      'Canteen Lunch Sandwich': [{ srcmatch: /<<canteenlunchoptions>>/g, applybefore: '<<set _resolve_school_meal to true>>', expected: 2 }],
      'Canteen Lunch Invite': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _resolve_school_meal to ($phase isnot 0 or $rng lt 51)>>', expected: 1 }],
      'Canteen Lunch Unpopular Student': [{ src: '<<canteenlunchoptions>>', applybefore: '<<set _resolve_school_meal to $phase isnot 1>>', expected: 1 }],
      Beach: [{ srcmatch: /\|Beach Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-resolve-meal-portion "milkshake">>', expected: 1 }],
      Park: [{ srcmatch: /\|Beach Milkshake\]\]>>[^\n]*?<<set \$milkshake -= 1>>/, applyafter: '<<deadwood-reblooms-resolve-meal-portion "milkshake">>', expected: 1 }],
      'Cafe Coffee Finish': [{ src: '<<link [[Next|Ocean Breeze]]>>', applyafter: '<<deadwood-reblooms-resolve-cafe-meal "coffee">>', expected: 1 }],
      'Cafe Eat': [{ src: '<<link [[Next|Ocean Breeze]]>>', applyafter: '<<if ["fruit salad", "gingerbread"].includes($phase)>><<deadwood-reblooms-resolve-cafe-meal $phase>><</if>>', expected: 1 }],
      'Cafe Pancakes': [
        {
          srcmatch: /<<link \[\[(?:Ignore the pervert and finish your food|Finish your food)\|Ocean Breeze\]\]>>/g,
          applyafter: '<<deadwood-reblooms-resolve-cafe-meal $phase>>',
          expected: 4
        }
      ]
    }
  });
}
