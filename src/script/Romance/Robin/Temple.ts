import Chastity from './Temple/Chastity';
import SecretPromise from './Temple/SecretPromise';
import Vigil from './Temple/Vigil';
import Vows from './Temple/Vows';

export default function RobinTemple(core: typeof maplebirch): void {
  SecretPromise(core);
  Vows(core);
  Chastity(core);
  Vigil(core);
  const { tool } = core;
  // 罗宾走原版普通服装生成，只有在神殿当值时才预选教袍，剧情指定的衣服优先。
  tool.macro.before('generateNPCClothes', function () {
    if (this.args[0]?.nam === 'Robin' && !T.npcClothesPreset && core.get('Romance')!.robin.temple.habit) T.npcClothesPreset = 'temple';
  });
  const nativePenance = ['Temple Arcade End', 'Sydney Temple Punish End', 'Ambulance Sydney'];

  // 两个结局随后还会推进时间，等原版处理完再同步月检日期。
  core.on(':passageend', passage => {
    if (nativePenance.includes(passage.title)) core.get('Romance')!.robin.temple.penance.reset();
  });

  core.once(':sugarcube', () => {
    const { macro } = tool;
    for (const direction of [1, -1]) {
      for (let amount = 1; amount <= 3; amount++) {
        const name = (direction > 0 ? 'g' : 'l').repeat(amount) + 'conviction';
        macro.create(name, (npc: string) => {
          const label = core.auto(npc) + lanSwitch("'s Faith", '的信仰');
          return macro.statChange(label, direction * amount, direction > 0 ? 'gold' : 'lblue');
        });
      }
    }
  });

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-robin-temple-hospital-followup', passage: 'Hospital front' },
    { widget: 'deadwood-reblooms-robin-temple-cleaning-link', passage: 'Temple Quarters' },

    // widget 要求正常房屋菜单的街道出口，贝利堵门时没有这个入口。
    { widget: 'deadwood-reblooms-robin-temple-home-link', passage: 'Deadwood Reblooms Property Home' },
    { widget: 'deadwood-reblooms-robin-temple-admission', passage: 'Temple Jordan' }
  );
  tool.addTo(
    'CustomLinkZone',
    { widget: [1, 'deadwood-reblooms-robin-temple-cleaning-link "garden"'], passage: 'Temple Garden' },
    { widget: [-1, 'deadwood-reblooms-robin-temple-quarters'], passage: 'Temple Quarters' },
    { widget: [-1, 'deadwood-reblooms-robin-temple-mass-presence'], passage: ['Temple Mass', 'Temple Mass Angel', 'Temple Mass Fallen Angel', 'Temple Mass Demon'] }
  );

  tool.inject({
    locationPassage: {
      Temple: [
        { src: '<<templeicon "pray">>', applybefore: "<<set _temple_menu to 'pray'>>", expected: 1 },
        // 原版先过一小时再进入弥撒正文，入场时记录同场者，跨过 13:00 也不丢失本场叙事。
        {
          srcmatchgroup: /\|Temple Mass(?: Angel| Fallen Angel| Demon)?\]\]>>/g,
          applyafter: '<<deadwood-reblooms-robin-temple-mass-record>>',
          expected: 4
        },
        // 两人的描述与各自入口相邻，罗宾留在普通大厅的人物区，不依赖链接数量定位。
        {
          src: '<<if C.npc.Sydney.init is 1 and $exposed lte 0>>',
          applybefore: '<<deadwood-reblooms-robin-temple-hall-link>>\n\t',
          expected: 1
        },
        // 共同月检延期时让大厅照常开放，两个计时器留到实际检查。
        {
          src: '<<elseif $temple_chastity_timer lte 0',
          to: "<<elseif maplebirch.get('Romance')?.robin.temple?.penance.due>><<deadwood-reblooms-robin-temple-examination>>\n<<elseif $temple_chastity_timer lte 0 and !maplebirch.get('Romance')?.robin.temple?.penance.pending",
          expected: 1
        }
      ],
      'Sydney Temple Pure': [
        // 神殿不主持第二份誓约，亵渎仪式独立结算。
        {
          src: '<<if !_sydneyStatus.includes("pure")>>',
          to: '<<if $Romance?.robin?.temple?.temple_promised is "Robin">><<deadwood-reblooms-robin-temple-promise-blocked>><<sydneyOptions>><<elseif !_sydneyStatus.includes("pure")>>',
          expected: 1
        }
      ],
      'Adult Shop Approach Sydney': [
        // 普通交谈已有返回。散场或赶演出时补上缺少的店内出口。
        {
          srcmatch: /(<<sydneyOptions>>)(?:\s*<<link \[\[[^|\]\r\n]+\|Adult Shop\]\]>><<\/link>>)?(?=\s*$)/,
          to: '$1\n<<if _sydney_location is "home" or (_sydney_location is "englishPlay" and $englishPlayRoles.Player isnot "none")>><<getouticon>><<lanLink ["Back", "返回"] "Adult Shop">><<endevent>><<set $eventskip to 1>><</lanLink>><br><</if>>',
          expected: 1
        }
      ],
      'Temple Confess': [
        // 在怨灵清空事件池之前添加罗宾告解事件。
        {
          src: '<<if _wraithConfess>>',
          applybefore: '<<deadwood-reblooms-robin-temple-confession-event>>\n',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      // 原版备忘与共同检查使用同一显示日期，不改动各自的月检计时。
      'Widgets Journal': [
        { src: '<<if $temple_chastity_timer lte 0>>', applybefore: '<<deadwood-reblooms-robin-temple-examination-days>>', expected: 1 },
        { srcmatch: /\$temple_chastity_timer/g, to: '_templeExamDays', expected: 3 }
      ],
      'Widgets Temple': [
        { src: '<<set _prayPassage to "Temple Pray">>', to: '<<set _prayPassage to _args[0] is "Robin" ? "Deadwood Reblooms Robin Temple Pray" : "Temple Pray">>', expected: 1 },
        { src: '<<if !_sydneyPray>>', to: '<<if !_sydneyPray and _args[0] isnot "Robin">>', expected: 1 }
      ]
    }
  });
}
