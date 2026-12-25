import Orphanage from './Robin/Orphanage';
import Rescue from './Robin/Rescue';
import RobinTemple from './Robin/Temple';
export default function (maplebirch: typeof window.maplebirch): void {
  RobinTemple(maplebirch);
  Orphanage(maplebirch);
  Rescue(maplebirch);
  // 饮品店使用独立地点，开店前查看空铺时仍显示原版街景。
  maplebirch.tool.patch.location.configure(
    'deadwood_reblooms_robin_shop',
    {
      folder: 'robin-shop',
      customMapping: () => (V.Romance?.robin?.shop ? 'deadwood_reblooms_robin_shop' : 'town'),
      base: {
        default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
        snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
        night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
        snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
      },
      // 原版按底部对齐：32×32 灯光层相对 32×38 底图上移 6 像素。
      emissive: {
        image: 'emissive.png',
        condition: () => Weather.lightsOn,
        color: '#fbff86dd',
        size: 4,
        intensity: 0.8
      },
      weather: {
        fogDistributionCurve: 1,
        rainSplashEnabled: true,
        fogEnabled: true,
        groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
      }
    },
    { overwrite: true }
  );

  // 这些入口补充当前场景，各 widget 按人物日程和剧情状态限制显示。
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-robin-independent-note-link', passage: 'Bedroom' },
    { widget: 'deadwood-reblooms-robin-wren-close', passage: "Robin's Lemonade Help" },
    { widget: 'deadwood-reblooms-robin-balloon-links', passage: 'Balloon Stand' },
    { widget: 'deadwood-reblooms-robin-shop-permit-link', passage: 'Town Hall Wait' },
    { widget: 'deadwood-reblooms-robin-night-link', passage: "Robin's Room Entrance" },
    { widget: 'deadwood-reblooms-robin-tentacle-plains-link', passage: 'Tentacle Plains' }
  );
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-robin-asylum-links'], passage: 'Asylum' });

  maplebirch.combat.actions.reg({
    id: 'robin-help',
    actionType: 'mouthaction',
    cond: () => {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-robin-help-ready>>');
      return T.deadwood_reblooms_robin_help_target >= 0;
    },
    display: () => lanSwitch('Call for Robin', '喊罗宾帮忙'),
    value: () => 'deadwood-reblooms-robin-help',
    color: 'def',
    effect: '<<deadwood-reblooms-robin-help>>'
  });

  // 谈妥反抗后在收租时并肩迎敌，首次胁迫罗宾的原版剧情仍优先。
  for (const name of ['rentdue', 'rentduerobin']) {
    maplebirch.tool.wrap(
      name,
      function (next) {
        const rent = maplebirch.get('Romance')?.robin.rent;
        if (!rent?.canFight || rent.firstFightDue) return next();
        if (name === 'rentduerobin') {
          new maplebirch.SugarCube.Wikifier(this.output, '<<rentdue 0>>');
          return;
        }
        const result = next();
        new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-robin-rent-links true>>');
        return result;
      },
      'storyinit'
    );
  }

  // 接受补款前只展示出价。婉拒后再交由原版处理欠租。
  maplebirch.tool.wrap(
    'rentnopay',
    function (next) {
      if (this.args[1] || V.passage === 'Rent Refuse' || V.robin.rent.collectedInRobinsRoom) return next();
      new maplebirch.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-robin-rent-aid ${Boolean(this.args[0])}>>`);
      if (!T.deadwood_reblooms_robin_rent_offered) return next();
    },
    'storyinit'
  );

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Rent': [
        {
          srcmatch: /<<if \$robin\.rent\.pcPaysForRobin(?=>>\s*<<set \$bailey\.rent\.amount \*= 2>>)/,
          applyafter: ' and !$Romance.robin.self_rent',
          expected: 1
        },
        {
          srcmatch: /<<widget "rentduerobin">>(?:(?!<<\/widget>>)[\s\S])*?(?=<<\/widget>>)/,
          applyafter: '<<deadwood-reblooms-robin-rent-links>>\n\t',
          expected: 1
        }
      ],
      'Asylum Widgets': [
        {
          src: '<<set $robin.reunion.whichToPlay to "asylum">>',
          applyafter: "\n\t<<if $Romance.robin.asylum.status is 'admitted'>><<unset $robin.reunion.whichToPlay>><</if>>",
          expected: 1
        }
      ],
      Pregnancy2: [
        {
          src: 'C.npc.Robin.init is 1',
          applyafter: " and $Romance.robin.asylum.status isnot 'admitted'",
          expected: 1
        }
      ]
    },
    locationPassage: {
      // 趁玩家仍在摊前报出结果，原版后续可能让玩家离开海滩。
      "Robin's Lemonade Help": [{ src: '<<if Time.hour gte 17>>', applybefore: '<<deadwood-reblooms-robin-lemonade-help>>', expected: 1 }],
      'Rent Fight': [
        {
          src: '<<maninit>>',
          applybefore: `<<set _robin_rent_warning to $phase2 is 'thug' and maplebirch.get('Romance')?.robin.rent.aid is 'short' and C.npc.Robin.dom gte 60>>
    <<if _robin_rent_warning>><<lanSwitch '"Behind you!" Robin calls from the doorway.' '“后面！”罗宾在门口喊了一声。'>><br><br><</if>>
    `,
          expected: 1
        },
        {
          src: "<<if (currentSkillValue('danceskill') + random(0,750)) gte 1100>>",
          to: "<<if (currentSkillValue('danceskill') + random(0,750)) gte (_robin_rent_warning ? 850 : 1100)>>",
          expected: 1
        }
      ],
      // 只跟随普通地点菜单，街道事件和孤儿院强制剧情不会经过这些锚点。
      'Cliff Street': [{ src: '<<beachicon>>', applybefore: '<<deadwood-reblooms-robin-shop-link>>\n\t\t', expected: 1 }],
      'Danube Street': [
        {
          srcmatch: /<<if \$exposed lte 0 and Time\.openingHours\(2\)>>(?=\s*<<spaicon>>)/,
          applybefore: '<<deadwood-reblooms-robin-tutor-link>>\n\t\t',
          expected: 1
        }
      ],
      Orphanage: [{ src: '<<gardenicon>>', applybefore: '<<deadwood-reblooms-robin-tutor-clue>><<deadwood-reblooms-robin-meteor-link "orphanage">>\n\t', expected: 1 }],
      // 钓鱼陪伴只接普通等待分支，约会结算只接海滩普通菜单。
      'Fishing Beach Wait': [{ src: '<<fishingBeachWaitAmbient>>', applyafter: '<<deadwood-reblooms-robin-fishing-wait>>', expected: 1 }],
      Beach: [{ src: '<<if Time.weekDay is 1 and Time.hour is 9 and !Weather.isOvercast>>', applybefore: '<<deadwood-reblooms-robin-fishing-return>>\n\t\t', expected: 1 }],
      // 保留原版探望、援助条件，仅排除本模组收容中的罗宾。
      'School Infirmary Wakeup': [
        {
          src: 'C.npc.Robin.init is 1',
          applyafter: " and $Romance.robin.asylum.status isnot 'admitted'",
          expected: 1
        }
      ],
      'Canteen Lunch Whitney Milking Strip Finish': [
        {
          src: 'C.npc.Robin.init is 1',
          applyafter: " and $Romance.robin.asylum.status isnot 'admitted'",
          expected: 1
        }
      ],
      'Canteen Kylar Whitney Intervene': [
        {
          src: 'C.npc.Robin.init is 1',
          applyafter: " and $Romance.robin.asylum.status isnot 'admitted'",
          expected: 1
        }
      ],
      'Canteen Kylar Whitney Intervene Finish': [
        {
          src: 'C.npc.Robin.init is 1',
          applyafter: " and $Romance.robin.asylum.status isnot 'admitted'",
          expected: 1
        }
      ],
      Sleep: [
        {
          src: '<<set $wardrobe_location to "wardrobe">>',
          applybefore: '<<deadwood-reblooms-robin-school-wake>>\n\t\t',
          expected: 1
        }
      ],
      "Bailey's Office Robin 2": [
        {
          src: '<<set $bailey.rent.amount *= 2>>',
          to: '<<if !$Romance.robin.self_rent>><<set $bailey.rent.amount *= 2>><</if>>',
          expected: 1
        }
      ],
      'Robin Options': [
        // 经营页会清理当前 NPC，回房后先选中罗宾再渲染代词。
        {
          src: '<<effects>>',
          applyafter: '\n<<if $NPCList[0].fullDescription isnot "Robin">><<npc Robin>><</if>><<person1>>',
          expected: 1
        }
      ],
      "Robin's Room Entrance": [
        {
          src: '<<elseif _robin_location is "school">>',
          applybefore: '<<elseif maplebirch.get("Romance")?.robin.schedule.note(_robin_location)>><<deadwood-reblooms-robin-room-note _robin_location>>\n',
          expected: 1
        },
        {
          src: '<<elseif $robin.punishment.current isnot "none">>',
          applybefore: `<<elseif $Romance.robin.asylum.status is 'admitted'>>
  <<npc Robin>><<person1>>
  <<if $Romance.robin.asylum.met>>
    <<lanSwitch "The room’s empty. Robin’s still in the asylum." '房间空着。罗宾还在精神病院。'>>
  <<elseif maplebirch.npc.memory('Robin').recall('deadwood-reblooms:taken')?.id is $Romance.robin.asylum.admitted_day>>
    <<lanSwitch "You knock out of habit. There’s no answer." '你习惯性地敲了敲门。没人应。'>>
  <<else>>
    <<run maplebirch.npc.memory('Robin').record('deadwood-reblooms:taken', null, $Romance.robin.asylum.admitted_day)>>
    <<lanSwitch "You knock. The door swings open. One of Robin’s slippers is wedged underneath it." '你敲了敲门，门就开了。罗宾的一只拖鞋卡在门底下。'>>
    <br><br>
    <<lanSwitch '“They took Robin away.” One of the orphans is peering out of the room opposite. “Two of them, in white coats. <<He>> kept asking them to wait for you.”' '“罗宾让人抓走了。”对面房里探出个脑袋。“两个穿白大褂的。<<He>>一直求他们再等一会儿，等你回来。”'>>
    <br><br>
    <<lanSwitch '“Where?” you ask.' '“抓到哪儿去了？”你问。'>>
    <br><br>
    <<lanSwitch '“The <span class="gold">asylum</span>. Don’t tell anyone I told you.” The door clicks shut.' '“<span class="gold">精神病院</span>。别说是我告诉你的。”对面的门咔哒一声关上了。'>>
  <</if>>
  <br><br><<endevent>>
  <<main_hall_icon>><<lanLink ['Main hall (0:01)', '大厅 (0:01)'] 'Orphanage'>><<pass 1>><</lanLink>>
`,
          expected: 1
        }
      ]
    }
  });
}
