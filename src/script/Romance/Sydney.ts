import Halloween from './Sydney/Halloween';
import SydneyScience from './Sydney/SydneyScience';
import SirrisEstate from './Sydney/SirrisEstate';

export default function (maplebirch: typeof window.maplebirch): void {
  Halloween(maplebirch);
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-sydney-dorm-links'], passage: 'Temple Quarters' },
    { widget: [1, 'deadwood-reblooms-sydney-garden-work-link'], passage: 'Temple Garden' },
    { widget: [-1, 'deadwood-reblooms-sydney-temple-links'], passage: 'Temple' }
  );
  // 店里只在悉尼回家且玩家尚未见过西里斯时缺少出口。
  maplebirch.tool.macro.after('sydneyOptions', function () {
    if (maplebirch.passage.title === 'Adult Shop Approach Sydney' && T.sydney_location === 'home' && !V.sydneySeen.includes('parent')) {
      new maplebirch.SugarCube.Wikifier(this.output, '<<getouticon>><<lanLink ["Back", "返回"] "Adult Shop">><<endevent>><<set $eventskip to 1>><</lanLink>><br>');
    }
  });
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Sydney': [
        // 提议属于共用 sydneyOptions 宏内部，Passage 链接区无法保持它在对话中的位置。
        {
          src: '<<if $location is "temple" and $sydneyChastityRemoveIntro>>',
          applybefore: '<<deadwood-reblooms-sydney-chastity-refit-link>>\n\t',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Temple Confess Self Temptation Goad': [
        // 悉尼慌忙离开时照原版结算纯洁。
        {
          src: '<<if $sydneyromance gte 1>>',
          to: '<<if $sydneyromance gte 1 and _sydneyStatus.includes("corrupt") and isLoveInterest("Sydney") and $sydneySeen?.includes("confessionRevealed")>>\n\t\t\t<<deadwood-reblooms-sydney-confession-cross-over>>\n\t\t<<elseif $sydneyromance gte 1>>',
          expected: 1
        }
      ],
      // 只记悉尼确实提过食堂的那一轮。原版紧接着就会清空 Sound。
      'Sydney Crawl Oral': [
        {
          src: '<<set $sydneyOral.Sound to 0>>',
          applybefore: `<<if _sydneyArousal is 'low' and $sydneyOral.Sound isnot 1 and _sydneyStatus.includes('corrupt')>><<run $sydneySeen.pushUnique('deadwood-reblooms:canteen')>><</if>>`,
          expected: 1
        }
      ],
      // 原版两个午餐入口共用这段。坐下后再问，吃饭仍走原版的随机事件。
      'Canteen Lunch Sydney': [
        { src: '<<if $phase2 is 1>>', applybefore: "<<if $passage is 'Canteen Lunch Sydney'>>", expected: 1 },
        {
          srcmatch: /<<if C\.npc\.Sydney\.love gte 10>>(?=\s*<<if !\$daily\.sydney\.writing)/,
          applybefore: '<<deadwood-reblooms-sydney-lunch>><<if _lunch_menu>><<exit>><</if>><</if>>',
          expected: 1
        }
      ]
    }
  });
  SydneyScience(maplebirch);
  SirrisEstate(maplebirch);
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-sydney-quarters-work-link', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-sydney-temple-shower-link', passage: 'Temple Cloister Showers' }
  );
}
