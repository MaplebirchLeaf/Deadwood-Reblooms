import Invitations from '@/module/DeadwoodReblooms/Invitations';
import Kylar from './Romance/Kylar';
import Whitney from './Romance/Whitney';
import LostLamb from './Romance/Kylar/LostLamb';
import Traits from './Romance/Traits';
import Robin from './Romance/Robin';
import Sydney from './Romance/Sydney';

export default function Romance(maplebirch: typeof window.maplebirch): void {
  const { tool } = maplebirch;
  const romance = maplebirch.get('Romance')!;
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
