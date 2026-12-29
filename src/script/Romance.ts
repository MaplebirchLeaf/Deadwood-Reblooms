import Kylar from './Romance/Kylar';
import Whitney from './Romance/Whitney';
import LostLamb from './Romance/Kylar/LostLamb';
import Traits from './Romance/Traits';
import Robin from './Romance/Robin';
import Sydney from './Romance/Sydney';

export default function Romance(maplebirch: typeof window.maplebirch): void {
  const { tool } = maplebirch;
  const romance = maplebirch.get('Romance');
  // 读档时恋人模块可能已关闭。只有正在演绎的两类梦境需要解冻。
  tool.addTo('Header', () => {
    if (!V.Romance || V.replayScene) return;
    const { passage } = maplebirch.SugarCube.State;
    if (V.Romance.kylar?.lost_lamb?.active && !(passage === 'Deadwood Reblooms Lost Lamb Memory' && romance?.kylar.lostLamb.active)) {
      return '<<deadwood-reblooms-lost-lamb-wake>>';
    }
    if (V.Romance.robin?.temple?.secret?.dream?.active && !(romance && passage.startsWith('Deadwood Reblooms Robin Temple Dream '))) {
      return "<<deadwood-reblooms-secret-dream-wake 'interrupted'>>";
    }
  });
  if (romance || maplebirch.get('StreetLife')) {
    maplebirch.npc.add({ nam: 'Wren' }, { important: () => C.npc.Wren.trust > 0 || !!romance?.courtship.together('Wren') });
    maplebirch.npc.addStats({
      trust: {
        position: 1,
        name: () => lanSwitch('Trust', '信任'),
        value: () => T.npcData.trust,
        maxValue: 300,
        activeIcon: 'img/misc/icon/romance/trust.png',
        inactiveIcon: 'img/misc/icon/romance/trust-empty.png',
        color: 'gold',
        requirements: () => T.npcData.nam === 'Wren' && !(V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === 'Wren')
      }
    });
  }
  if (romance || maplebirch.get('Temple')) {
    // 离开原版问答就会清空问题列表。凯拉尔的梦和石灰窑共用主教实际讲过的回答。
    maplebirch.dynamic.State.add('append', ':deadwood-reblooms-auriga', {
      extra: { passage: ['Temple Confessor Intro Ask'] },
      cond: () => V.confessorQuestion === 'auriga' && V.confessorQuestions?.includes('auriga') && V.per_npc.bishop && !V.replayScene && !V.statFreeze && !V.frozenValues,
      action: () => maplebirch.npc.memory('per:bishop').add('deadwood-reblooms:auriga')
    });
  }
  if (!romance) return;
  tool.macro.wrap(
    'relationshiptext',
    function (next) {
      const name = T.npc;
      if (name !== 'Remy' && name !== 'Wren' && name !== 'Mason') return next();
      if (V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === name) return next();
      const court = romance.courtship;
      if (name === 'Mason') {
        next();
        if (court.mason.reserved) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-mason-status>>');
        return;
      }
      if (name === 'Remy') {
        if (V.remy.lastMetAt === 'undergroundFarm' || (!court.remy.guarded && !court.familiar(name) && !court.remy.terms)) return next();
      } else if (C.npc.Wren.trust >= 0 && !court.together(name)) return next();
      new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-courtship-status>>');
    },
    ':storyinit'
  );
  Traits(maplebirch);
  Robin(maplebirch);
  Sydney(maplebirch);
  Kylar(maplebirch);
  Whitney(maplebirch);
  LostLamb(maplebirch);
  tool.addTo('Journal', 'deadwood-reblooms-romance-journal');
  tool.macro.before('sydneyOptionsTalk', function () {
    new maplebirch.SugarCube.Wikifier(
      this.output,
      "<<if $passage is 'Library Rental Counter'>><<deadwood-reblooms-sydney-science-transfer-link>><</if>><<deadwood-reblooms-secret-promise-talk 'Sydney'>><<deadwood-reblooms-sydney-visit-followup>><<deadwood-reblooms-lost-lamb-sydney-link>>"
    );
  });
  tool.macro.before('robinbully', function () {
    new maplebirch.SugarCube.Wikifier(
      this.output,
      "<<deadwood-reblooms-robin-temple-room-link>><<deadwood-reblooms-secret-promise-talk 'Robin'>><<deadwood-reblooms-robin-plans>><<deadwood-reblooms-robin-room-links>>"
    );
  });
  tool.macro.before('lemonade_stand_options', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-robin-lemonade-links>>');
  });
  tool.macro.before('robinChocolateOfferHelp', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-robin-chocolate-links>>');
  });
  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-robin-savings', passage: "Robin's Room Entrance" });

  const couples = [
    ['Remy', '雷米'],
    ['Wren', '伦恩'],
    ['Mason', '梅森'],
    ['Charlie', '查里']
  ];
  maplebirch.get('DeadwoodReblooms')!.debug.register('Romance', {
    title: ['Romance', '恋人'],
    traits: "<<deadwood-reblooms-debug-romance 'traits'>>",
    journal: "<<run maplebirch.get('Romance').preview('journal')>>",
    tests: Object.entries(romance.scenes).flatMap<[string, string, string]>(([id, [en, cn, target, , ...required]]) => {
      if (required.some(name => !maplebirch.get(name))) return [];
      const group =
        couples.find(([name]) => id.startsWith(name.toLowerCase())) ??
        (id.startsWith('kylar')
          ? ['Kylar', '凯拉尔']
          : id.startsWith('lamb')
            ? ['Lost Lamb', '迷途羔羊']
            : id.startsWith('whitney') || id === 'unease'
              ? ['Whitney', '惠特尼']
              : target.startsWith('Sirris') || id === 'reschedule'
                ? ['Sirris Estate', '西里斯庄园']
                : target.startsWith('Robin Temple') || ['vigil', 'folio', 'confess', 'confessVow', 'confessRent'].includes(id)
                  ? ['Robin at the temple', '神殿罗宾']
                  : /Sydney|Science|Canteen/.test(target) || id === 'late' || id === 'transferLibrary'
                    ? ['Sydney', '悉尼']
                    : ['Robin', '罗宾']);
      return [[group[0] + ' · ' + en, group[1] + ' · ' + cn, `<<deadwood-reblooms-debug-romance '${id}'>>`]];
    })
  });
}
