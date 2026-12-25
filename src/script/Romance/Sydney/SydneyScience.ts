export default function (maplebirch: typeof window.maplebirch) {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-sydney-science-inspection-leave', passage: 'Science Lesson' },
    { widget: 'deadwood-reblooms-sydney-science-anatomy', passage: ['Science Event3', 'Science Undress', 'Science Refusal', 'Science Undress Desk'] }
  );

  // 两种课程都在原版事件入池的位置登记，保留抽取顺序。
  maplebirch.tool.wrap(
    'addinlineevent',
    function (next) {
      const [event] = this.args;
      const owner = event === 'scienceChemicals' ? 'eventsscience' : event === 'scienceBook' ? 'eventssciencesafe' : undefined;
      if (owner && this.contextHas(context => context.name === owner)) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-sydney-science-events>>');
      return next();
    },
    'storyinit'
  );

  maplebirch.tool.inject({
    locationPassage: {
      'Science Lesson': [
        // 西里斯实际授课时才安排座位，保留原版的专注、社交与课堂事件。
        { src: '<<scienceicon>>', applybefore: '<<deadwood-reblooms-sydney-science-intro>>', expected: 1 },
        {
          srcmatch: /<<link \[\[[^|\]\r\n]+\|Science Lesson Socialise\]\]>><<\/link>>/,
          to: '<<set _deadwood_reblooms_chat to maplebirch.get("Romance").sydney.chat>><<if _deadwood_reblooms_chat>><<lanLink ["Chat with Sydney", "和悉尼聊天"] "Science Lesson Socialise">><</lanLink>><<else>>$&<</if>>',
          expected: 1
        },
        {
          src: '<<gharass>>',
          applybefore: '<<if _deadwood_reblooms_chat>><<glove "Sydney">><</if>>',
          expected: 1
        }
      ],
      'Science Lesson Focus': [{ src: '<<advancelesson>>', applybefore: '<<deadwood-reblooms-sydney-science-focus>>', expected: 1 }],
      'Science Lesson Socialise': [
        {
          src: '<<if $cool gte',
          to: '<<if maplebirch.get("Romance").sydney.chat>><<deadwood-reblooms-sydney-science-chat>><<elseif $cool gte',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Events Science': [
        {
          src: '<<if $sydneyScience is 1>>',
          to: '<<if maplebirch.get("Romance").sydney.classmate>>',
          expected: 1
        },
        {
          src: '<<if $cool gte 80>>',
          to: '<<set _deadwood_reblooms_partner to maplebirch.get("Romance").sydney.classmate>><<if _deadwood_reblooms_partner or $cool gte 80>><<if _deadwood_reblooms_partner>><<deadwood-reblooms-sydney-science-partner>><<else>>',
          expected: 1
        },
        {
          srcmatch: /<<link \[\[[^|\]\r\n]+\|Science Dissection\]\]>>(?=<<scienceskill>>)/,
          applybefore: '<</if>>',
          expected: 1
        },
        // 用事件开头和最后一个动作作为两个短边界，不捕获整段原版事件。
        {
          src: '<<addinlineevent "scienceDelinquents" 2>>',
          applyafter: '\n\t\t<<if isLoveInterest("Sydney") and maplebirch.get("Romance").sydney.classmate>><<deadwood-reblooms-sydney-science-protect>><<else>>',
          expected: 1
        },
        {
          srcmatch: /\|Science Pick\]\]>><<set \$phase to 2>><<detention 2>><<\/link>><<gdelinquency>>/,
          applyafter: '\n\t\t<</if>>',
          expected: 1
        }
      ]
    }
  });
}
