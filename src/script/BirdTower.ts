import traits from './DeadwoodReblooms/Traits';
import type { HawkChild } from '../module/BirdTower/Growth';

export default function BirdTower(core: typeof maplebirch): void {
  const tower = core.get('BirdTower')!;
  const { macro } = core.tool;
  const trait = traits(core, 'birdtower', 'Special Traits');
  core.tool.patch.traits.add(trait('falconer', 'green', () => tower.falconer));

  macro.wrap(
    'updateChildActivity',
    function (next) {
      const child = V.childRecords![this.args[0]];
      if (child?.species !== 'hawk' || !childIsBorn(child) || !['tower', 'otherNest'].includes(child.development.location ?? '')) return next();
      tower.growth.activity(child as HawkChild);
    },
    ':storyinit'
  );

  macro.wrap(
    'childrenEvents',
    function (next) {
      if (V.passage !== 'Childrens Home' || V.location !== 'tower') return next();
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-birdtower-events $location $passage>>');
    },
    ':storyinit'
  );

  const activities = new Set([
    'beg',
    'GreatHawk',
    'weather',
    'GoldRing',
    'Fledgling_fly',
    'explore',
    'Fledgling_preen',
    'Fledgling_perch',
    'Subadult_fly',
    'Subadult_preen',
    'Subadult_perch',
    'rest',
    'hunting'
  ]);
  macro.wrap(
    'hawkChildActivity',
    function (next) {
      const id = this.args[0];
      const { development, deadwood_reblooms } = V.childRecords![id] as HawkChild;
      if (deadwood_reblooms?.size_hint) new core.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-birdtower-child-growth ${id}>>`);
      if (!activities.has(development.activity ?? '')) return next();
      new core.SugarCube.Wikifier(this.output, `<span class="no-numberify"><<deadwood-reblooms-birdtower-child-activity ${id}>></span>`);
    },
    ':storyinit'
  );

  core.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-birdtower-pool-link'], passage: 'Bird Tower Rainwater Pool' });
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-birdtower-hunt-ambush', passage: 'Bird Hunt Ambush Point' });
  macro.wrap(
    'flight_hunt_return',
    function (next) {
      if (!V.passage.startsWith('Bird Hunt Ambush ') || V.bird.hunts.duo || tower.hunt.leader === null) return next();
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-birdtower-hunt-return>>');
    },
    ':storyinit'
  );

  // 巨鹰只喂还没吃饱的小鹰，原版负责分食和扣库存。
  macro.before(
    'bird_hunt_children_events',
    () => {
      T.childrenIds = tower.hungry.map(child => child.childId);
      T.childrenTotal = T.childrenIds.length;
    },
    ':storyinit'
  );
  macro.after(
    'bird_hunt_children_events',
    () => {
      const eating = new DateTime(Time.date).addHours(-3);
      for (const id of T.childrenEating) {
        const child = V.childRecords![id] as HawkChild;
        tower.eat(child, 1, eating);
      }
    },
    ':storyinit'
  );
  macro.after(
    'flight_hunt_end',
    () => {
      if (tower.hunt.ids.length) tower.resetHunt();
    },
    ':storyinit'
  );

  // 原版巢穴未满足升级条件时会提前退出。把独立工程放在下一项之前。
  macro.before(
    'towerBuildOption',
    function () {
      if (this.args[0] !== 'firepit') return;
      new core.SugarCube.Wikifier(this.output, '<<if $bird.upgrades.otherNest isnot undefined>><<towerBuildOption otherNest>><</if>><<deadwood-reblooms-birdtower-windbreak-build>>');
    },
    ':storyinit'
  );

  // 产蛋时两巢都算家里的孩子。查看和喂食仍只统计所在的巢。
  const family = {
    srcmatch: /getChildrenAt\("tower"\)\.find\(child => child\.species is "hawk" and childIsBorn\(child\)\)(?!>>\s*<<set _childrenTotal )/g,
    to: "maplebirch.get('BirdTower').count",
    expected: 2
  };
  core.tool.inject({
    widgetPassage: {
      'Widgets Bird': [
        {
          srcmatch: /!\$daily\.birdBabyFeed/g,
          to: "!$daily.birdBabyFeed and maplebirch.get('BirdTower').hungry.length",
          expected: 3
        },
        {
          srcmatch: /<<link \[\[[^|\]\r\n]+\|Bird Tower Hunt End Children\]\]>><<set \$bird\.materials\.lurkers -=1>><<endevent>><<\/link>>/g,
          to: '<<lanLink ["Feed the chicks", "喂小鹰"] "Deadwood Reblooms BirdTower Hunt End Food">><<deadwood-reblooms-birdtower-feed>><<endevent>><</lanLink>>',
          expected: 2
        },
        {
          src: '<<if $_lurkerLoot gte 1>>',
          applybefore: '<<deadwood-reblooms-birdtower-hunt-loot $_lurkerLoot>><<set $_lurkerLoot -= _birdtower_fed>>\n',
          expected: 1
        },
        {
          src: '<<case "nest">>',
          applybefore: '<<case "otherNest">><<deadwood-reblooms-birdtower-nest-upgrade $_upgrade>>\n',
          expected: 1
        }
      ],
      'Widgets children': [
        {
          src: '<<set $_text_output to $childRecords[$_id].development.firstWord>>',
          applyafter:
            '<<if $childRecords[$_id].species is "hawk">><<if $_text_output is "Mama">><<set $_text_output to lanSwitch("Mama", "妈妈")>><<elseif $_text_output is "Dada">><<set $_text_output to lanSwitch("Dada", "爸爸")>><</if>><</if>>',
          expected: 1
        },
        {
          src: '<<if $childRecords[_args[0]].development.interactionsTotal>>',
          applybefore: '<<deadwood-reblooms-birdtower-child-feeding _args[0]>>\n',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Children Activity Events': [
        {
          srcmatchgroup: /<<link \[\[[^\]\r\n]*\|Childrens Home\]\]>><<unset \$childActivityEvent>><<endevent>><<\/link>>/,
          to: '<<if $location is "tower" and $childRecords[$childActivityEvent.childid]?.development.location is "otherNest">><<deadwood-reblooms-birdtower-activity-return>><<else>>$&<</if>>',
          expected: 1
        }
      ],
      'Bird Tower Great Hawk Egg Laying 2': [family],
      'Bird Tower Player Egg Laying': [family],
      'Bird Tower': [
        family,
        {
          srcmatch: /<<if getChildrenAt\("tower"\)\.find\([^\n]+?>>(?=\s*<<set _childrenTotal )/,
          applybefore: '<<deadwood-reblooms-birdtower-nest-links>>',
          expected: 1
        }
      ],
      'Bird Hunt Start Alone': [
        {
          src: '<<effects>>',
          applyafter: '<<deadwood-reblooms-birdtower-hunt-invitation>>',
          expected: 1
        }
      ],
      Moor: [
        {
          src: '<<elseif $eventskip is 0>>',
          applyafter: '<<deadwood-reblooms-birdtower-moor-event>>',
          expected: 1
        }
      ],
      'Bird Hunt Event': [
        {
          src: '<<if Weather.bloodMoon>>',
          applybefore: '<<deadwood-reblooms-birdtower-hunt-trespasser>>',
          expected: 1
        }
      ],
      'Bird Tower Perch': [
        {
          src: '<<bird_schedule>>',
          applyafter: '\n<<deadwood-reblooms-birdtower-first-flight>>',
          expected: 1
        }
      ],
      'Bird Tower Hunt Ask': [
        {
          src: '<<set $bird.hunts.duo to true>>',
          applybefore: '<<deadwood-reblooms-birdtower-first-hunt>>',
          expected: 1
        }
      ],
      'Moor Passage Swim': [
        {
          src: '<<if $swimmingSuccess>>',
          to: '<<if $swimmingSuccess and $museumAntiques.antiques.antiquegoldring isnot "notFound">><<lanSwitch "You crawl onto the bank. All you find in the sand is a sliver of wet stone." "你爬上岸，从沙里摸出一块湿漉漉的碎石。">><br><br><<lanLink ["Next", "继续"] "Moor Passage Swim 2">><<set $BirdTower.scene.empty_bank to true>><</lanLink>><<elseif $swimmingSuccess>>',
          expected: 1
        }
      ],
      'Moor Passage Swim 2': [
        {
          srcmatch: /Faced with an impenetrable darkness,[^<]+<<daylight>>\./,
          to: '<<lanSwitch "$&" "前方一片漆黑，你只好转身游回岸边发光的植物旁。你沿着岸边找到了另一个出口，顺着斜坡往上走，终于又见到了<<daylight>>。">>',
          expected: 1
        },
        {
          srcmatch: /(<br><br>\s*)([^<]+<br><br>)(?=\s*<<if _wraithEvent>>)/,
          to: '$1<<if $BirdTower.scene.empty_bank>><<unset $BirdTower.scene.empty_bank>><<else>>$2<</if>>',
          expected: 1
        }
      ]
    }
  });
}
