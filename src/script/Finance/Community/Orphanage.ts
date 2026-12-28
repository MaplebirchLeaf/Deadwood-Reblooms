export default function Orphanage(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.macro.before('robinbully', function () {
    new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-property-invitation-link 'Robin' 'Robin Options'>><<deadwood-reblooms-finance-orphanage-robin-link>>");
  });
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-finance-orphanage-office-link', passage: "Bailey's Office" });
  maplebirch.tool.inject({
    locationPassage: {
      Orphanage: [
        {
          src: 'and averyMansionScore() gte 130',
          applybefore: 'and !maplebirch.get("Finance")?.orphanage.blocksAdoption ',
          expected: 1
        }
      ]
    }
  });
}
