import foodstuff from '@/assets/MoreTransformations/foodstuff.yaml';

export default function Bottles(core: typeof maplebirch): void {
  const catalog = core.tool.patch.foodstuff;
  for (const [key, item] of Object.entries(core.yaml.load(foodstuff) as typeof catalog.data)) catalog.add(key, item);
  const { bottles } = core.get('MoreTransformations')!.vampire;
  core.tool.addTo('CustomLinkZone', { passage: 'Hospital Foyer', widget: [-1, 'deadwood-reblooms-vampire-bank'] });
  core.tool.macro.after('farm_actions', function () {
    if (V.passage === 'Farm Work' && bottles.sty) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-sty>>');
  });
}
