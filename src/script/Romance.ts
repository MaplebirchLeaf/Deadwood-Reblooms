import Invitations from '@/module/DeadwoodReblooms/Invitations';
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
    // 原版搜索、播放标记早于正文。只记录玩家实际见过的内容，不能据此让凯拉尔知道调查结果。
    const manor: Record<string, string> = {
      'Manor Kylar Word 2': 'parents',
      'Manor Kylar Secret 4': 'attic',
      'Manor Kylar Secret 5': 'question',
      'Manor Garden Trim': 'trim',
      'Library Altar Forbidden 2': 'missingPages',
      'Temple Scriptorium Altar Letters': 'letters',
      'Manor Tape 4': 'tape',
      'Manor Tape 5': 'tapeParents'
    };
    maplebirch.dynamic.State.add('append', ':deadwood-reblooms-manor', {
      extra: { passage: Object.keys(manor) },
      cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues && !V.nextPassage && !V.nextPassageCheck,
      action: () => maplebirch.npc.memory('Kylar').add('deadwood-reblooms:' + manor[maplebirch.SugarCube.State.passage])
    });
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
  tool.macro.before('sydneyOptionsTalk', function () {
    if (!Invitations.sydneyTalk) return;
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
}
