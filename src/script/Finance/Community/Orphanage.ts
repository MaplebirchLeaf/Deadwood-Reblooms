export default function Orphanage(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.macro.before('robinbully', function () {
    new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-property-invitation-link 'Robin' 'Robin Options'>><<deadwood-reblooms-finance-orphanage-robin-link>>");
  });
  maplebirch.tool.macro.wrap(
    'robinpay',
    next => {
      if (!maplebirch.get('Finance')!.orphanage.robinFree) return next();
    },
    ':storyinit'
  );
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-finance-orphanage-office-link', passage: "Bailey's Office" });
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Robin': [{ src: 'and !$weekly.robin.gavePcSavings', applyafter: ' and !maplebirch.get("Finance").orphanage.robinFree', expected: 1 }],
      'Widgets Journal': [
        { src: '<<if $bailey.rent.daysUntilDue isnot undefined>>', applybefore: '<<if !maplebirch.get("Finance").orphanage.pcFree>>', expected: 1 },
        { src: '<<if $bailey.rent.confiscation?.items?.length gt 0>>', applybefore: '<</if>>', expected: 1 }
      ]
    },
    locationPassage: {
      Orphanage: [
        {
          src: 'and averyMansionScore() gte 130',
          applybefore: 'and !maplebirch.get("Finance")?.orphanage.blocksAdoption ',
          expected: 1
        }
      ],
      "Bailey's Office": [
        {
          srcmatchgroup: /!\$robin\.rent\.pcPaysForRobin/g,
          applyafter: ' and !$Romance?.robin.self_rent and !maplebirch.get("Finance").orphanage.pcFree and !maplebirch.get("Finance").orphanage.robinFree',
          expected: 2
        }
      ]
    }
  });
}
