import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function NPCTransformations(maplebirch: MaplebirchCore): void {
  // 只接悉尼本人的完整结算。
  maplebirch.tool.wrap(
    'ejaculation-sydney',
    function (next) {
      const result = next();
      if (this.args[0] !== 'short') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-sydney-angelic>>');
      return result;
    },
    'storyinit'
  );

  maplebirch.tool.inject({
    locationPassage: {
      'Robin Bird Visit': [
        {
          src: '<<if $harpy gte 6>>',
          applybefore: '<<deadwood-reblooms-robin-bird "garden">>',
          expected: 1
        }
      ],
      'Robin Bird Visit Sing': [
        {
          srcmatch: /<<link (?=\[\[[^|\]\r\n]+\|Robin Bird Visit End\]\]>>)/,
          applybefore: '<<deadwood-reblooms-robin-bird "song">>',
          expected: 1
        }
      ],
      'Robin Hug': [{ srcmatch: /<<robinhug(?=[\s>])/, applybefore: '<<deadwood-reblooms-robin-bird-reaction "hug">>', expected: 1 }],
      'Robin Hug Cuddle': [{ src: '<<robinoptions>>', applybefore: '<<deadwood-reblooms-robin-bird-reaction "cuddle">>', expected: 1 }],
      'Garden Robin Hug': [{ srcmatch: /<<link \[\[[^|\]\r\n]+\|Garden Flowers\]\]>>/, applybefore: '<<deadwood-reblooms-robin-bird-reaction "garden_hug">>', expected: 1 }],
      'Bed Robin Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to 0>>/, applybefore: '\n\t<<deadwood-reblooms-robin-bird-reaction "combat">>\n', expected: 1 }],
      'Robin Room Bed Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to 0>>/, applybefore: '\n\t<<deadwood-reblooms-robin-bird-reaction "combat">>\n', expected: 1 }],
      'Temple Sydney': [{ src: '<<sydneyOptions>>', applybefore: '<<deadwood-reblooms-sydney-tf-reaction "temple">>', expected: 1 }],
      'Sydney Temple Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to -10>>/, applybefore: '\n\t<<deadwood-reblooms-sydney-tf-reaction "combat">>\n', expected: 1 }],
      'Sydney Temple Pure Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to -10>>/, applybefore: '\n\t<<deadwood-reblooms-sydney-tf-reaction "combat">>\n', expected: 1 }],
      'Sydney Temple Corrupt Sex': [{ src: '<<set $NPCList[0].condom to false>>', applyafter: '\n\t<<deadwood-reblooms-sydney-tf-reaction "combat">>', expected: 1 }],
      'Sydney Peek Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to -10>>/, applybefore: '\n\t<<deadwood-reblooms-sydney-tf-reaction "combat">>\n', expected: 1 }],
      'Sydney Crawl Sex': [{ srcmatch: /<<\/if>>\s*<<set \$enemyanger to -10>>/, applybefore: '\n\t<<deadwood-reblooms-sydney-tf-reaction "combat">>\n', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Robin': [
        {
          srcmatch: /<<if \$(?:robinPostMortem|robin\.reunion\.pcCanTellAboutUb)>>/,
          applybefore: '<<if $passage is "Robin\'s Room Entrance">><<deadwood-reblooms-robin-bird-reaction "daily">><</if>>\n\t\t',
          expected: 1
        },
        { src: '<<robinbully>>', applybefore: '<<deadwood-reblooms-robin-bird "room">>', expected: 1 },
        {
          srcmatch: /\|Robin Harpy\]\]>>(?=\s*<<pass 20>>)/g,
          applyafter: '<<if maplebirch.get("NPCTransformations")?.robin.sing()>><<npcincr Robin trauma -1>><</if>>',
          expected: 2
        }
      ],
      'Widgets Sydney': [
        {
          srcmatch: /<<widget ["']sydneyLibrary["']>>\s*<<npc ["']Sydney["']>><<person1>>\s*<<run statusCheck\(["']Sydney["']\)>>/,
          applyafter: '\n\t<<deadwood-reblooms-sydney-tf-reaction "library">>',
          expected: 1
        }
      ],
      'Widgets Temple': [
        {
          // 共同行为在点击并完成祈祷后才结算，保留原版事件与时间优先级。
          src: '<<pass 60>><<set $phase to 2>>',
          applybefore: '<<set $_steadfast to _sydneyPray and $location is "temple", $_source to $passage, $_day to Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay)>>',
          expected: 1
        },
        {
          src: '<<pass 60>><<set $phase to 2>>',
          applyafter: '<<if $_steadfast and $passage is $_source and Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) is $_day>><<deadwood-reblooms-sydney-steadfast>><</if>>',
          expected: 1
        },
        { src: '<<lawareness>><<lstress>><<larousal>>', applyafter: '<<if _sydneyPray>><<deadwood-reblooms-sydney-steadfast "hint">><</if>>', expected: 1 }
      ]
    }
  });

  maplebirch.tool.wrap('takeNPCVirginity', function (next) {
    const [target] = this.args;
    const name = typeof target === 'string' ? target : V.NPCList[target]?.fullDescription;
    if (name !== 'Sydney') return next();
    const vow = C.npc.Sydney?.virginity.temple === true;
    const result = next();
    // 形态迁移读取原版结算后的誓约状态。
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-sydney-fall ${vow}>>`);
    return result;
  });

  for (const name of ['combatInseminate', 'npcPregnancyRoll'] as const) {
    maplebirch.tool.wrap(name, function (next) {
      if (V.consensual !== 1) return next();
      const npc = name === 'combatInseminate' ? V.NPCList[this.args[0]] : undefined;
      const applies =
        name === 'combatInseminate'
          ? npc?.fullDescription === 'Sydney' && ['vagina', 'vaginadouble', 'anus', 'anusdouble'].includes(npc.penis)
          : this.args[0] === 'Sydney' && this.args[2] === 'pc' && (this.args[5] ?? 'deep') === 'deep';
      if (!applies || !maplebirch.get('NPCTransformations') || !V.settings.transformDivineEnabled || V.statFreeze || V.replayScene || C.npc.Sydney?.init !== 1 || C.npc.Sydney.state !== 'active')
        return next();
      const demon = maplebirch.npc.Transformation.get('Sydney', 'demon');
      if (demon.level < 6 || demon.build < 90) return next();
      // 原版 0.5.13.8 的受孕宏直接从第十个参数读取强制判定。
      if (name === 'npcPregnancyRoll') {
        const argumentCount = this.args.length;
        const forced = this.args[9];
        this.args[9] = true;
        try {
          return next();
        } finally {
          if (argumentCount > 9) this.args[9] = forced;
          this.args.length = argumentCount;
        }
      }
      // 玩家方沿用原版动作标记，防护和受孕资格仍由原处理器判断。
      const overrides = { vaginaaction: 'forceImpregnation', anusaction: 'forceImpregnation' };
      const previous = Object.keys(overrides).map(key => [key, Object.getOwnPropertyDescriptor(V, key)] as const);
      try {
        Object.assign(V, overrides);
        return next();
      } finally {
        for (const [key, descriptor] of previous) {
          if (descriptor) Object.defineProperty(V, key, descriptor);
          else delete V[key];
        }
      }
    });
  }
}
