import { wrap } from '../compat/Framework';
/** 原版段落只注入短 widget 调用，玩法逻辑由高塔模块处理。 */
export default function BirdTowerScript(maplebirch: typeof window.maplebirch): void {
  // 已交给博物馆的戒指在鹰塔停用后也不能再从原版地点领取。
  maplebirch.tool.inject({
    locationPassage: {
      'Moor Passage Swim': [
        {
          src: '<<if $swimmingSuccess>>',
          to: '<<if $swimmingSuccess and $museumAntiques?.antiques?.antiquegoldring isnot "notFound">><<lanSwitch "You swim through the current and crawl onto a sandy bank. The glimmer is only a reflection from the glowing shore." "你穿过水流，爬上沙岸。那点微光只是对岸发光植物的倒影。">><br><br><<lanLink ["Next", "继续"] "Moor Passage Walk">><</lanLink>><br><<elseif $swimmingSuccess>>',
          expected: 1
        }
      ]
    }
  });
  if (!maplebirch.get('BirdTower')) return;

  maplebirch.tool.patch.traits.add({
    title: 'Special Traits',
    name: () => maplebirch.t('deadwood-reblooms:birdtower:trait:falconer:name'),
    colour: 'green',
    has: () => V.BirdTower?.seen?.subadult === true && V.BirdTower.seen.immature === true,
    text: () => maplebirch.t('deadwood-reblooms:birdtower:trait:falconer:text')
  });

  // 补丁随模块启用，长叙事放在对应的 Twee widget 中。
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Bird': [
        {
          srcmatch: /!\$daily\.birdBabyFeed/g,
          to: "maplebirch.get('BirdTower').hungry.length > 0",
          expected: 3
        },
        {
          srcmatch: /<<set \$daily\.birdBabyFeed to true>>/g,
          to: '',
          expected: 3
        },
        {
          srcmatch: /Bird Tower Hunt End Children\]\]>><<set \$bird\.materials\.lurkers -=1>>/g,
          to: 'Deadwood Reblooms BirdTower Hunt End Food]]>><<deadwood-reblooms-birdtower-feed>>',
          expected: 2
        },
        {
          src: '<<set $childRecords[_childrenEating[$_cc]].development.activity to "lurkerEat">>',
          applybefore: '<<set $childRecords[_childrenEating[$_cc]].development.fed_daily to Math.min(2, ($childRecords[_childrenEating[$_cc]].development.fed_daily ?? 0) + 1)>>',
          expected: 1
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
          src: '<<case "lurkerEat">>',
          applybefore:
            '<<case "beg" "GreatHawk" "weather" "GoldRing" "Fledgling_fly" "explore" "Fledgling_preen" "Fledgling_perch" "Subadult_fly" "Subadult_preen" "Subadult_perch" "rest" "hunting">><<deadwood-reblooms-birdtower-child-activity _args[0]>>\n',
          expected: 1
        },
        {
          src: '<<if $childRecords[_args[0]].development.interactionsTotal>>',
          applybefore: '<<deadwood-reblooms-birdtower-child-feeding _args[0]>>\n',
          expected: 1
        },
        {
          src: '<<widget "hawkChildActivity">>\n\t<span class="no-numberify">',
          applyafter: '<<deadwood-reblooms-birdtower-child-growth _args[0]>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Bird Tower Build': [
        {
          src: '<<towerBuildOption nest>>',
          applyafter: '<<if $BirdTower.nest.hinted>><<towerBuildOption otherNest>><</if>><<deadwood-reblooms-birdtower-windbreak-build>>',
          expected: 1
        },
        {
          src: '<<effects>>',
          applyafter: '<<deadwood-reblooms-birdtower-nest-growth>>',
          expected: 1
        }
      ],
      'Childrens Home': [
        {
          src: '<<childrenEvents $location $passage>>',
          to: '<<if $location is "tower">><<deadwood-reblooms-birdtower-events $location $passage>><<else>><<childrenEvents $location $passage>><</if>>',
          expected: 1
        }
      ],
      'Children Activity Events': [
        {
          srcmatch: /<<link \[\[[^\]\r\n]*\|Childrens Home\]\]>><<unset \$childActivityEvent>><<endevent>><<\/link>>/,
          to: '<<deadwood-reblooms-birdtower-activity-return>>',
          expected: 1
        }
      ],
      'Bird Tower': [
        {
          src: '<<if $bird.clean gte 100>>',
          applybefore: '<<deadwood-reblooms-birdtower-nest-link>><<deadwood-reblooms-birdtower-windbreak-link>>',
          expected: 1
        },
        {
          src: '<<bird_schedule>>',
          applyafter: '<<deadwood-reblooms-birdtower-fledgling>>',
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
      'Bird Tower Rainwater Pool': [
        {
          src: '<<if $bird.activity is "bathe" and $bird.state is "home">>',
          applyafter: '<<deadwood-reblooms-birdtower-pool-link>>',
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
          src: '<<birdEggLayEvent "perch">>',
          applyafter:
            '\n<<elseif maplebirch.get("BirdTower").at("tower").some(child => child.development.grow_hint_subadult is 1) and $bird.state is "home" and ["groom","sing"].includes($bird.activity) and Weather.precipitation isnot "rain">>\n<<deadwood-reblooms-birdtower-first-flight>>\n',
          expected: 1
        }
      ],
      'Bird Tower Hunt Ask': [
        {
          src: '<<if $bird.hunts.unlocked is false>>',
          applybefore: '<<deadwood-reblooms-birdtower-first-hunt>>',
          expected: 1
        }
      ],
      'Bird Hunt Ambush Point': [
        {
          src: '<<effects>>',
          applyafter: '<<deadwood-reblooms-birdtower-hunt-ambush>>',
          expected: 1
        }
      ],
      'Bird Tower Great Hawk Egg Laying Hunt Finish': [
        {
          // 先让同行鹰崽分食原版战利品，再清空这次队伍。
          src: '<<flight_hunt_loot>>\n<</if>>',
          applyafter: '\n<<deadwood-reblooms-birdtower-hunt-clear>>',
          expected: 1
        }
      ]
    }
  });

  // 鹰崽使用扩展活动，其他孩子仍由原版宏处理。
  wrap(
    maplebirch,
    'updateChildActivity',
    function (next) {
      const childId = this.args[0];
      const bird = maplebirch.get('BirdTower');
      const child = V.childRecords[childId];
      if (!bird || child?.species !== 'hawk' || !childIsBorn(child)) return next();
      bird.activity(childId);
    },
    'storyinit'
  );
}
