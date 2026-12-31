export default function Bottles(core: typeof maplebirch): void {
  const { bottles } = core.get('MoreTransformations')!.vampire;
  core.tool.addTo('CustomLinkZone', { passage: 'Hospital Foyer', widget: [-1, 'deadwood-reblooms-vampire-bank'] });
  core.tool.macro.after('farm_actions', function () {
    if (V.passage === 'Farm Work' && bottles.sty) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-sty>>');
  });
}
