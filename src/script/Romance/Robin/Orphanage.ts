export default function Orphanage(maplebirch: typeof window.maplebirch): void {
  const gone = '$Romance.robin.bailey_defeated';
  maplebirch.npc.Schedule.get('Bailey')
    .bind()
    .when(() => V.Romance?.robin.bailey_defeated, 'unknown');

  // 只从原版各组抽走需要贝利在场的事件，仍按当天的希望、反叛分组。
  const events = [
    ['norm', '1,2,3,7,8,9,11,12,14,15' + (maplebirch.get('Breakthroughs') ? ',16,17,18,19' : '')],
    ['hopehi', '3,4,5'],
    ['hopelo', '1,2,3,4,5,7'],
    ['rebhi', '3,4,5,6,8'],
    ['reblo', '4,5']
  ].map(([group, choices]) => ({
    srcmatch: new RegExp(`(<<widget "homeevent${group}">>\\s*<<switch )(random\\(1, \\d+\\))`),
    to: `$1${gone} ? either(${choices}) : $2`,
    expected: 1
  }));

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Journal': [
        {
          src: '<<if $mason_pond is 1>>',
          to: `<<if ${gone} and ($mason_pond is 1 or $mason_pond is 2)>><li><<watericon "waterside_wolfcave">><<lanSwitch 'You can have a spring built in the orphanage garden for ' '可以在孤儿院花园修建泉池，花费'>><<printmoney 500000>><<lanSwitch '.' '。'>></li><<elseif $mason_pond is 1>>`,
          expected: 1
        }
      ],
      'Widgets Home Events': [
        ...events,
        { src: '&& !$yearly.firstSnow', applyafter: ` && !${gone}`, expected: 1 },
        {
          // 跳过贝利追租，保留已经替孤儿付钱后的回礼和后续阁楼入口。
          src: '<<switch $home_event_count>>',
          applybefore: `<<if ${gone} and ($home_event_count is 1 or ($home_event_count is 4 and $orphan_rent isnot "paid"))>><<set $home_event_count++>><</if>>`,
          expected: 1
        }
      ],
      'Widgets Sleep': [
        { src: '!$daily.bailey.wokePcForSchool', applyafter: ` and !${gone}`, expected: 1 },
        { src: '!Memories.Robin.has("pcKnowsRobinPaysBailey")', applybefore: `!${gone} and `, expected: 1 }
      ]
    },
    locationPassage: {
      'Robin Hug Break': [{ src: 'or Memories.Robin.has("toldBaileyAboutPcBreakdown")', applybefore: `or ${gone} `, expected: 1 }],
      'Robin Money': [{ src: '<<set $robin.rent.missedPayments += 1>>', to: '<<if !maplebirch.get("Finance").orphanage.robinFree>>$&<</if>>', expected: 1 }],
      Orphanage: [
        {
          srcmatch: /<<officeicon>>[^\n]+\|Bailey's Office\]\]>>[^\n]+\s*<br>/,
          to: `<<if !${gone} or $kylar.owlCamera is "givenToOrphan" or ($pub_hack_job is 3 and !$hacker_tasks.includes("bailey")) or isPubfameTaskAccepted("bailey")>>$&<</if>>`,
          expected: 1
        },
        { srcmatchgroup: /<<elseif (?=\$(?:babyIntros\?\.Bailey|mine\?\.freed|bailey\.reunionToPlay))/g, applyafter: `!${gone} and `, expected: 4 },
        {
          srcmatch: /(\$hoursGoneFromHome gte 168[^>]*>>\s*<<generatey1>><<person1>>\s*)([^<]+)/,
          to: `$1<<if ${gone}>><<lanSwitch 'Someone has pinned a missing person’s poster to the wall. It’s your picture. Underneath it, several children have scrawled their names and the address of the orphanage.' '墙上贴着一张寻人启事，照片上是你。底下歪歪扭扭写了好几个孩子的名字和孤儿院的地址。'>><<else>>$2<</if>>`,
          expected: 1
        },
        {
          src: '<<elseif $loft_whitney is 1>>',
          applybefore: `<<elseif ${gone} and ($loft_whitney is 1 or $loft_whitney is 2)>><<set $loft_whitney += 2>><<lanSwitch 'A whiff of cigarette smoke drifts down from the loft. Someone’s left the hatch open.' '一股烟味从楼上传来。有人忘了关阁楼的活板门。'>><br><br><<lanLink ['Next','继续'] 'Orphanage'>><<endevent>><</lanLink>>`,
          expected: 1
        },
        {
          srcmatch: /<<endevent>><<npc Bailey>><<person1>>[\s\S]*?(?=<<link \[\[[^|]+\|Orphanage\]\]>>)/,
          to: `<<if ${gone}>><<endevent>><<lanSwitch 'Someone starts a paper fight. By the time you leave, there’s wrapping paper in the rafters.' '不知道谁先扔了个纸团。等你走时，连房梁上都挂着彩纸。'>><br><br><<else>>$&<</if>>`,
          expected: 1
        }
      ],
      'Orphanage Loft Intro 2': [
        {
          src: '<<effects>>',
          applyafter: `<<if ${gone}>><<lanSwitch '“What’s up there?” Both children are halfway up the ladder behind you. You move over to let them see.' '“上面有什么？”回头一看，两个孩子都已经爬上了梯子。你往旁边挪了挪，让他们也看看。'>><br><br><span class="gold"><<lanSwitch 'You’ve discovered the orphanage loft.' '你发现了孤儿院的阁楼。'>></span><br><br><<else>>`,
          expected: 1
        },
        { src: '<<specialClothesUnlock "item" "dark pendant">>', applybefore: '<</if>>', expected: 1 }
      ],
      "Bailey's Office": [
        { src: '<<npc Bailey>><<person1>>', applybefore: `<<if ${gone}>><<deadwood-reblooms-orphanage-office>><<else>>`, expected: 1 },
        { src: '<<if _options isnot 2>>', applybefore: '<</if>>', expected: 1 }
      ],
      Garden: [
        { src: '!$monthly.bailey.stoodAtLotusPond', applybefore: `!${gone} and `, expected: 1 },
        {
          srcmatch: /(<<elseif Memories.Wren.has\("pcToldAboutLoft"\)[^>]*>>)([\s\S]*?)(?=<<link \[\[[^|]+\|Home Well Intro\]\]>>)/,
          to: `$1<<if ${gone}>><<generate1>><<generate2>><<person1>><<lanSwitch '“Give us a hand.” Two of the older orphans have dragged a slab of stone halfway across the grass. Behind the bushes you spot the lip of a well.' '“搭把手。”两个年长的孤儿合力拖着一块石板。你顺着草地上的拖痕望去，灌木丛后露出了一圈井沿。'>><br><br><<else>>$2<</if>>`,
          expected: 1
        },
        { src: '<<if Memories.Wren.has("uncoveredOrphanageWell")>>', applybefore: '<<deadwood-reblooms-orphanage-spring>>', expected: 1 }
      ],
      'Garden Voyeurism Masturbate Finish': [{ src: '$orgasmdown gte 1 and $timer gt 0', to: `(${gone} or ($orgasmdown gte 1 and $timer gt 0))`, expected: 1 }],
      'Orphanage Ward': [
        {
          srcmatch: /(<<effects>>\s*)([^<]+)(?=<<switch Time.dayState>>)/,
          to: `$1<<if ${gone}>><<lanSwitch 'The door to the youth ward stands open.' '孤儿院幼儿区的门敞着。'>><<else>>$2<</if>>`,
          expected: 1
        }
      ]
    }
  });
}
