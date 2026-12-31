export default function Donors(core: typeof maplebirch): void {
  const { donors } = core.get('MoreTransformations')!.vampire;
  core.tool.addTo('BeforeLinkZone', { passage: donors.sites, widget: 'deadwood-reblooms-vampire-ask' });
  core.tool.macro.before('robinbully', function () {
    if (V.location === 'home') new core.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-vampire-ask 'Robin'>>");
  });
}
