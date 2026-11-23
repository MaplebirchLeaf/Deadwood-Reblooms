import Meals from './Resolve/Meals';

/** 遭遇与噩梦沿用原版结算，完整休息与药柜复用原有入口。 */
export default function Resolve(maplebirch: typeof window.maplebirch): void {
  const resolve = maplebirch.get('Resolve');
  const { macro } = maplebirch.tool;
  macro.define('sanity', (amount: number = 0) => resolve?.change(amount));
  for (const [name, direction] of [
    ['dread', 1],
    ['fascination', -1]
  ] as const) {
    macro.define(name, (amount: number = 0) => {
      if (amount > 0) resolve?.change(0, amount * direction);
      else if (amount < 0 && resolve?.active && resolve.state.mood * direction > 0) resolve.rest(0, amount);
    });
  }
  macro.define('psyche-rest', (sanity: number = 0, relief: number = 0) => resolve?.rest(sanity, -relief));
  // 与原版相同，重复符号只表示提示幅度，不承担属性结算。
  for (const stat of ['sanity', 'dread', 'fascination'] as const) {
    for (const amount of [-3, -2, -1, 1, 2, 3]) {
      macro.create(`${(amount < 0 ? 'l' : 'g').repeat(Math.abs(amount))}${stat}`, (show = true) =>
        macro.statChange(
          stat === 'sanity' ? lanSwitch('Sanity', '理智') : stat === 'dread' ? lanSwitch('Dread', '恐惧') : lanSwitch('Fascination', '入迷'),
          amount,
          amount > 0 === (stat === 'sanity') ? 'green' : 'red',
          () => !!resolve?.active && Boolean(show)
        )
      );
    }
  }
  if (!resolve) return;
  Meals(maplebirch);
  maplebirch.tool.addTo('DegreesBox', 'deadwood-reblooms-psyche-attribute');
  maplebirch.tool.addTo('DegreesBonusDisplay', 'deadwood-reblooms-psyche-willpower');
  maplebirch.tool.addTo('SubjectBoxBonusDisplay', 'deadwood-reblooms-psyche-subjects');
  maplebirch.tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-psyche-skills');
  maplebirch.tool.addTo('StatusBar', 'deadwood-reblooms-psyche-status', 'deadwood-reblooms-resolve-needs-status');
  maplebirch.tool.addTo('MobileStats', 'deadwood-reblooms-psyche-mobile-status', 'deadwood-reblooms-resolve-needs-mobile');
  maplebirch.tool.addTo('Statistics', 'deadwood-reblooms-psyche-statistics');
  maplebirch.tool.addTo('Cheats', 'deadwood-reblooms-psyche-cheats-content');
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-psyche-journal');
  maplebirch.once(':storyready', () => {
    for (const pill of setup.pills) {
      if (!['harper', 'asylum'].includes(pill.type)) continue;
      pill.effects.push(`<<psyche-rest 0 ${pill.type === 'asylum' ? 200 : 100}>>`);
    }
  });
  const passages = [
    'Bedroom',
    'Temple',
    'Temple Garden',
    'School Library',
    'Park',
    'High Street',
    'Wolf Street',
    'Harvest Street',
    'Residential Alleyways',
    'Lake Shore',
    'Pirate Deck',
    'Deadwood Reblooms Property Home'
  ];
  // 原版地点与强制事件先执行，玩家可在正常行动菜单中停下来平复恐惧。
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-psyche-calm', passage: passages });
  maplebirch.tool.inject({
    widgetPassage: {
      Widgets: [
        {
          // 在四科与分支版本完成原有学习修正后，只缩放正收益一次。
          src: '<<set V[$_subject + "_exam"] to Math.clamp(',
          applybefore: '<<if $_gain gt 0>><<set $_gain *= maplebirch.get("Resolve")?.learning ?? 1>><</if>>',
          expected: 1
        }
      ],
      'Widgets Sleep': [
        {
          // 只有完整睡过一小时才恢复，保留中途惊醒与噩梦结算。
          src: '<<set Weather.BodyTemperature.addActivity("sleep")>>',
          applyafter: '<<deadwood-reblooms-psyche-sleep>>',
          expected: 1
        },
        { src: '<<set $wraith.nightmare to 2>>', applyafter: '<<dread 200>><<sanity -30>>', expected: 1 }
      ],
      'Widgets Temple': [
        {
          // 只在原版救赎祈祷的一小时实际结束后结算，独自或与悉尼祈祷共用。
          src: '<<pass 60>><<set $phase to 2>>',
          applyafter: '<<psyche-rest 10 100>>',
          expected: 1
        }
      ],
      'Widgets Nightmares': [
        {
          // 现实状态恢复后只结算一次余悸，普通噩梦不扣超自然理智。
          src: '<<unset $activeNightmare>>',
          applyafter: '<<dread `maplebirch.get("LostLamb")?.reward ? 90 : 120`>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Asylum Depths Mirror 4 Willpower': [
        {
          // 沿用原版意志结果与选择文字，在离开清醒结局时结算。
          srcmatch: /<<link \[\[[^|]+\|Asylum Depths Mirror 4 3\]\]>><<endevent>><<\/link>>/,
          to: '<<lanLink ["Next", "继续"] "Asylum Depths Mirror 4 3">><<deadwood-reblooms-psyche-mirror>><<endevent>><</lanLink>><<if maplebirch.get("Resolve")?.active and !$Resolve.mirror>><<if $Resolve.sanity lt 1000>><<gsanity>><</if>><<ggdread>><</if>>',
          expected: 1
        }
      ],
      'Asylum Depths Mirror 4 Dance': [
        {
          srcmatch: /<<link \[\[[^|]+\|Asylum Depths Mirror 4 3\]\]>><<endevent>><<\/link>>/,
          to: '<<lanLink ["Next", "继续"] "Asylum Depths Mirror 4 3">><<deadwood-reblooms-psyche-mirror>><<endevent>><</lanLink>><<if maplebirch.get("Resolve")?.active and !$Resolve.mirror>><<lsanity>><<ggfascination>><</if>>',
          expected: 1
        }
      ],
      'Gwylan Hypnosis Insight Wake': [
        {
          // 共用洞察各条支线的实际完成入口，重绘与读档不触发恢复。
          srcmatch: /<<link \[\[[^|]+\|Gwylan Hypnosis End\]\]>><<endevent>><<\/link>>/,
          to: '<<lanLink ["Go back in the shop", "回商店里"] "Gwylan Hypnosis End">><<deadwood-reblooms-psyche-insight>><<endevent>><</lanLink>><<if maplebirch.get("Resolve")?.active and $Resolve.insight isnot Time.date.timeStamp>><<if $Resolve.mood gt 0>><<llldread>><<elseif $Resolve.mood lt 0>><<lllfascination>><</if>><</if>>',
          expected: 1
        }
      ]
    }
  });
}
