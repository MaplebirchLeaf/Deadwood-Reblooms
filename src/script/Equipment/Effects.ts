const lostRod = new Set([
  'Fishing Forest Lake Swarm Let Go',
  'Fishing Pier Swarm Let Go',
  'Fishing Pier Tentacles Let Go',
  'Fishing Moor Hiker Molestation Finish',
  'Fishing Moor Spiked Drink Molestation Finish'
]);

export default function Effects(core: typeof maplebirch): void {
  const { hands, carry } = core.get('Equipment')!;
  const { tool, dynamic } = core;
  // 只提高原版野外采集的下限。园艺加成、入库和留种仍由原流程结算。
  tool.macro.before(
    'tending_pick',
    function () {
      if (!/^(Forest |Moor )/.test(V.passage) || !carry.ready) return;
      const bag = carry.bag;
      if (bag?.name !== 'hiking backpack' || bag.integrity <= 0) return;
      const room = carry.room;
      const [, min = 1, max = 5] = this.args;
      if (!room || max < 5 || max <= min) return;
      this.args[1] = min + Math.ceil(((max - min) * room) / (4 * carry.size(bag)));
      this.args[2] = max;
    },
    ':storyinit'
  );
  // 赌局借来的竿只用于本场钓鱼。让原版照常穿回被卸下的装备。
  tool.macro.before(
    'wearActiveFishingRodProp',
    function () {
      if (V.passage.startsWith('Fishing Pier ') && V.daily.fishing?.fishingPier?.whitney?.phase === 'bet' && !hands.item('fishing_rod')) {
        new core.SugarCube.Wikifier(this.output, '<<wearProp "active fishing rod">>');
      }
    },
    ':storyinit'
  );
  dynamic.State.add('gate', 'deadwood-reblooms-handheld', { action: hands.refresh });
  dynamic.Time.add('onBefore', 'deadwood-reblooms-handheld', { action: hands.refresh });

  // 口袋里的钓竿可以让店主卖鱼饵，但原版下竿仍要求手持。
  tool.onInit(() => {
    const ownsRod = window.playerOwnsFishingRod;
    window.playerOwnsFishingRod = () => ownsRod() || carry.owns('fishing_rod');
  });
  tool.wrap('updatesidebarimg', next => {
    const mobile = document.getElementById('mobileStats');
    if (mobile) {
      const visible = V.options.fishingBaitSelection !== 'dropdown' && V.worn.handheld.type.includes('fishing_rod');
      if (visible !== !!mobile.querySelector('#bait-mobile-sidebar')) return core.SugarCube.UIBar.update();
    }
    return next();
  });

  // 暂时束缚走 bindtemp，只有原版会丢下手持物的场景才处理另一只手。
  const dropLeft = () => {
    if (pcAreArmsBound('left') && V.worn.handheld_left.name !== 'naked') core.SugarCube.Wikifier.wikifyEval('<<generalRuined "handheld_left" false "worn">>');
  };
  tool.macro.after('bind', dropLeft, ':storyinit');
  tool.macro.before('unbind', dropLeft, ':storyinit');
  tool.wrap(
    'handheldruined',
    function (next) {
      if (lostRod.has(V.passage)) {
        for (const where of ['worn', 'carried'] as const) {
          const rod = hands.item('fishing_rod', where);
          if (rod) return new core.SugarCube.Wikifier(this.output, `<<generalRuined "${rod.slot}" false "${where}">>`);
        }
        return;
      }
      const bait = V.fishing.currentBait;
      const result = next();
      if (pcAreArmsBound('both')) dropLeft();
      // 原版在销毁前清空鱼饵。如果丢的是另一件物品，或钓竿因诅咒未被销毁，保留原选择。
      if (bait !== undefined && hands.item('fishing_rod')) V.fishing.currentBait = bait;
      return result;
    },
    ':storyinit'
  );
  // 只在原版直接读取物品名、指定损坏部位或额外检查空手的地方分辨左右手。
  dynamic.State.add('gate', 'deadwood-reblooms-bookbag', {
    extra: { passage: ['Gwylan Ocean Breeze', 'School Passout Gang Rape'] },
    action: () => {
      T.school_bag = hands.describe('bookbag');
    }
  });
  const bag = { srcmatchgroup: /\$worn\.handheld\b/g, to: '_school_bag' };
  const school = {
    srcmatchgroup: /\$worn\.handheld\.name isnot "naked"(?= and !\$worn\.handheld\.type\.includes\("bookbag"\))/g,
    to: '($& or $worn.handheld_left.name isnot "naked")'
  };
  const label = (type: string, expected: number) => ({
    srcmatchgroup: /\$worn\.handheld\.(name|cn_name_cap)\b/g,
    to: `<<print maplebirch.get("Equipment").hands.describe("${type}").$1>>`,
    expected
  });
  tool.inject({
    widgetPassage: {
      'Widgets Events Science': [{ ...school, expected: 1 }],
      'Widgets Events English': [{ ...school, expected: 2 }],
      'Widgets School Events': [
        label('bookbag', 1),
        { src: '<<handheldruined>>', to: '<<set $_bag to maplebirch.get("Equipment")?.hands.item("bookbag")>><<if $_bag>><<generalRuined $_bag.slot false "worn">><</if>>', expected: 1 }
      ],
      'Ambient Weather And Seasonal Event Widgets': [label('rainproof', 1)]
    },
    locationPassage: {
      'Fishing Whitney Decline Game Fight Finish': [
        {
          srcmatch: /<<if !\$worn\.handheld\.type\.includes\("fishing_rod"\)>>[\s\S]*?<<set \$worn\.handheld to clone\(setup\.clothes\.handheld\.find\(.+?\)\)>>/,
          to:
            '<<if !$worn.handheld.type.includes("fishing_rod") and !$carried.handheld.type.includes("fishing_rod")>>' +
            '<<lanSwitch \'"Here." Whitney snatches a rod from a friend and props it against the railing beside you.\' \'“喏。”惠特尼从朋友手里抢过一根鱼竿，往你身旁的栏杆上一搁。\'>><br><br><<wearProp "active fishing rod">>',
          expected: 1
        }
      ],
      'Bird Tower': [
        {
          src: '<<if $bird.duster is true>>',
          to: '<<if $bird.duster is true and !$worn.handheld.cursed and !$carried.handheld.index and $worn.handheld_left.name isnot "feather duster">>',
          expected: 1
        }
      ],
      'Gwylan Ocean Breeze': [{ ...bag, expected: 12 }],
      'School Passout Gang Rape': [{ ...bag, expected: 5 }],
      'Mansion Talk Chat 2': [{ srcmatchgroup: /(<<print )\$worn\.handheld\.(name|cn_name_cap)(>>)/g, to: '$1maplebirch.get("Equipment").hands.describe("rainproof").$2$3', expected: 1 }],
      'Robin Walk Home': [label('rainproof', 2)]
    }
  });
}
