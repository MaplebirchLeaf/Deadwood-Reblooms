import Invitations from '@/module/DeadwoodReblooms/Invitations';

export default class Meetings {
  public static register(core: typeof maplebirch): void {
    const romance = core.get('Romance');
    const estate = core.get('Finance')?.realEstate;
    if (!romance && !estate) return;

    // DoLX 的临时相遇会 exitAll。只在人物确实有空时让它接手，保留原场景的后续选项。
    core.tool.wrap('perfumeryMoment', function (next) {
      const name = this.args[0];
      if (['Robin', 'Kylar', 'Whitney', 'Sydney'].includes(name)) {
        if (!Invitations.available(name) || estate?.outings.overlaps(name, 0)) return;
        if (name === 'Sydney' && (romance?.sydney.templeStay || romance?.sydney.estateVisitActive)) return;
      }
      return next();
    });
    core.tool.wrap('kylarFountainCheck', function (next) {
      if (!Invitations.available('Kylar') || !Invitations.available('Whitney') || estate?.outings.overlaps('Kylar', 0) || estate?.outings.overlaps('Whitney', 0)) {
        T.kylarFountain = false;
        return;
      }
      return next();
    });
    core.tool.wrap('robinCafeOptions', function (next) {
      if (Invitations.available('Robin') && !estate?.outings.overlaps('Robin', 15)) return next();
    });
    // 约会至少要留出往返公寓的两段路。长分支仍按实际经过的时间结算。
    core.tool.macro.before('whitneyOptions', () => {
      T.whitneyTownFree = Invitations.available('Whitney') && !Invitations.whitneyBusy && !estate?.outings.overlaps('Whitney', 40);
    });
    core.dynamic.State.add('gate', 'deadwood-reblooms-dolx-whitney-visit', {
      extra: { passage: ['Orphanage'] },
      action: () => {
        T.whitneyCanVisit = Invitations.available('Whitney') && !estate?.outings.overlaps('Whitney', 0);
      }
    });
    core.tool.inject({
      widgetPassage: {
        'Widgets Whitney': [{ src: 'and !$daily.whitney.townShopping', applyafter: ' and _whitneyTownFree', expected: 1 }]
      },
      locationPassage: {
        Orphanage: [{ src: 'and C.npc.Whitney.lust is 100 and ($whitney_orphanage_special_seen', applybefore: 'and _whitneyCanVisit ', expected: 1 }],
        'Ocean Breeze Work': [
          { srcmatchgroup: /<<if robinCafeShiftNow\(\) and/g, to: '<<if getRobinLocation() is "cafe" and robinCafeShiftNow() and', expected: 2 },
          {
            src: '!["school", "sleep"].includes(getRobinLocation())',
            to: '["orphanage", "deadwood_reblooms_home"].includes(getRobinLocation())',
            expected: 1
          }
        ]
      }
    });
  }
}
