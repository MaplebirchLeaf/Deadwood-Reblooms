import type { Rule } from './RBE';

// 独立版 RBE 和 DoLX 共用约会、独占与公寓日程。房租买断不改变贝利的去留。
export default class Bailey {
  public static readonly evening = '!$bailey.mod.dates.scheduled and !$bailey.mod.dates.allNightScheduled';
  public static readonly flat = '$bailey.syndrome.active or ($Romance.robin.bailey_defeated and $bailey.mod.monogamous)';
  public static readonly journal = [
    { src: 'Time.hour lte 20 and !$bailey.mod.dates.attended', to: 'Time.hour lt 20 and $bailey.rent.daysUntilDue gt 0 and !$bailey.mod.dates.attended', expected: 1 },
    {
      src: 'flat this weekend, between <span class="gold"><<ampm 21 00>></span> and <span class="gold"><<ampm 6 00>>',
      to: 'flat this weekend, between <span class="gold"><<ampm 19 00>></span> and <span class="gold"><<ampm 2 00>>',
      expected: 1
    }
  ];

  private static reconcile(): void {
    const mod = V.bailey?.mod;
    if (!mod?.dates) return;
    const { dates, halloween } = mod;
    if (V.Romance?.robin.bailey_defeated) {
      // 只取消孤儿院的待办。已付费用、历次赴约、周末期限和关系记忆仍由 RBE 持有。
      if (dates.scheduled || dates.allNightScheduled || dates.attended || dates.pcStoodUp) {
        dates.scheduled = dates.allNightScheduled = dates.attended = dates.pcStoodUp = false;
      }
      if (halloween?.scheduled && halloween.attended !== halloween.scheduled) delete halloween.scheduled;
    } else {
      // 旧档撞期时采用门口原有的接人顺序。两场普通约会共用 attended，不能让日结处理两次。
      if (dates.allNightScheduled && dates.scheduled) dates.scheduled = false;
      if ((dates.scheduled || dates.allNightScheduled) && halloween?.scheduled === Time.year && halloween.attended !== Time.year && Time.monthName === 'October' && Time.monthDay === 31)
        delete halloween.scheduled;
    }
  }

  private static relationships(core: typeof maplebirch): void {
    // RBE 只认固定的六个恋人栏位。订立约定时同步清空扩展栏，解除后交还原菜单。
    core.tool.macro.after('baileyMonogamyClaim', () => {
      if (V.bailey.mod.monogamous) V.MoreLoveInterestsAndNPCAvatars.extra.length = 0;
    });
    core.tool.macro.wrap('loveInterest', function (next) {
      if (V.alternateCharacter || !V.bailey?.mod?.monogamous) return next();
      new core.SugarCube.Wikifier(this.output, '<<baileyMonogamyLILock>>');
    });
  }

  public static register(core: typeof maplebirch, rules?: Rule[]): void {
    if (core.get('MoreLoveInterestsAndNPCAvatars')) Bailey.relationships(core);
    const rent = core.get('Romance')?.robin.rent;
    if (!rent) return;
    const evict = rent.evict.bind(rent);
    rent.evict = () => {
      evict();
      Bailey.reconcile();
    };
    core.on(':passagestart', Bailey.reconcile, 'Bailey appointments');

    core.once(':storyready', Bailey.schedule);
    core.once(':passagestart', Bailey.reminder);
    Bailey.passages(core, rules);
  }

  private static schedule(): void {
    const host = window as typeof window & {
      baileyFlatState: () => string;
      baileyWeekendClose: (day: number) => number;
      baileyWeeksMissed: () => number;
    };
    // Time.days 以开局时刻换日。周六凌晨履约也应记在这个周末，周一零点即结算整周。
    const close = host.baileyWeekendClose;
    const missed = host.baileyWeeksMissed;
    host.baileyWeekendClose = day => close(day === Time.days ? (Time.date.midnight.timeStamp - Time.startDate.midnight.timeStamp) / TimeConstants.secondsPerDay : day);
    host.baileyWeeksMissed = () => Math.round(missed());

    const flatState = host.baileyFlatState;
    host.baileyFlatState = () => {
      const state = flatState();
      if (state === 'leaving' && V.Romance?.robin.bailey_defeated) return 'away';
      if (state !== 'home' || Time.hour !== 19) return state;
      const { dates, halloween } = V.bailey.mod;
      if ((dates.scheduled || dates.allNightScheduled) && V.bailey.rent.daysUntilDue > 0) return 'away';
      if (Time.monthName === 'October' && Time.monthDay === 31 && Time.minute <= 30 && halloween.scheduled === Time.year && halloween.attended !== Time.year && !V.possessed) return 'away';
      return state;
    };
  }

  private static reminder(): void {
    // RBE 在 storyready 才添加侧栏日程。原版提醒器只比较整点，舞会接人到 19:30 为止。
    const gala = setup.events.find((event: { name: string }) => event.name === 'bailey halloween gala');
    if (!gala) return;
    gala.text = gala.text.replace('<<ampm 19 00>>', '<<ampm 18 30>>');
    Object.defineProperty(gala, 'endhour', { configurable: true, get: () => (Time.hour === 19 && Time.minute > 30 ? 18 : 19) });
  }

  private static passages(core: typeof maplebirch, rules?: Rule[]): void {
    // 只有真正应门时才谈独占。错过周末沿用原来的一周一次警告，敲门本身不算履约。
    const options = `<<if $Romance.robin.bailey_defeated and $bailey.mod.monogamous>>
      <<if !$weekly.bailey.mod.monogamyWarning and baileyWeeksMissed() gte 1>>
        <<set $weekly.bailey.mod.monogamyWarning to 1>>
        <<lanSwitch '"Where were you last weekend? I stopped collecting rent. I still expect you here."' '“上周末你人呢？我不收房租了，你就连门也不敲了？”'>>
        <<if baileyWeeksMissed() gte 3>><<npcincr Bailey love -3>><<llllove "Bailey">>
        <<elseif baileyWeeksMissed() gte 2>><<npcincr Bailey love -2>><<lllove "Bailey">>
        <<else>><<npcincr Bailey love -1>><<llove "Bailey">><</if>><br><br>
      <</if>>
      <<baileyMonogamyOptions>>
    <</if>>`.replace(/\n +/g, '');
    // 收款、通胀和解除独占仍走原选项。仅替换在公寓谈完后的办公室出口。
    const visit =
      '<<if $bailey.mod.monogamous and Time.isWeekEnd() and baileyFlatState() is "home">><<link `lanSwitch("Go inside (0:05)", "进去 (0:05)")` "Bailey Flat Weekend Visit">><</link>><br><</if>>';
    const ending = (reply: string) => [
      {
        srcmatchgroup: /<<effects>><<person1>>/g,
        to: `$&<<if $Romance.robin.bailey_defeated>><<lanSwitch ${reply}>><br><br>${visit}<<link \`lanSwitch("Leave", "离开")\` "Flats">><<endevent>><</link>><<exit>><</if>>`,
        expected: 1
      }
    ];
    const locationPassage = {
      'Bailey Date Menu': [
        {
          srcmatchgroup: /<<if \$bailey\.mod\.dates\.times(?:Short|Medium) gte 1(?=>>)/g,
          to: '$& and !(Time.monthName is "October" and Time.monthDay is 31 and $bailey.mod.halloween.scheduled is Time.year)',
          expected: 2
        }
      ],
      'Bailey Flat Door': [
        {
          srcmatchgroup: /<<link \[\[[^\n|]+\|Bailey Flat Weekend Visit\]\]>>|<<set \$seductiondifficulty to 8000>>/g,
          to: options + '$&',
          expected: 2
        }
      ],
      'Bailey Monogamy Release Pay': ending(`'Bailey pockets the money. "Done." The door shuts in your face.' '贝利把钱塞进口袋。“两清了。”门在你面前关上了。'`),
      'Bailey Monogamy Release Refuse': ending(`'"Thought so." Bailey taps the doorframe. "Our deal stands."' '“我就知道。”贝利敲了敲门框。“还按老规矩来。”'`)
    };
    if (!rules) {
      core.tool.inject({ locationPassage });
      return;
    }
    // 独立版的新增段落晚于框架补丁载入，交给 RBE 的 TweeReplacer 同批处理。
    for (const [passage, patches] of Object.entries(locationPassage)) {
      for (const { srcmatchgroup, to } of patches) rules.push({ passage, findRegex: srcmatchgroup.source, all: true, replace: to });
    }
  }
}
