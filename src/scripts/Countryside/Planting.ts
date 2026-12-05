import type { MushroomBed } from '../../modules/Countryside/Mushrooms';
import { species, type OrchardSpecies } from '../../modules/Countryside/Orchard/Species';
import BedView from './Planting/View';

export default function Planting(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-planting-links'], passage: 'Farm Woodland' },
    { widget: [-1, 'deadwood-reblooms-forest-mushroom-bed'], passage: ['Eden Plots', 'Wolf Cave Plots'] },
    { widget: [-1, 'deadwood-reblooms-lake-blueberries'], passage: 'Lake Waterfall' }
  );
  maplebirch.tool.defineS('deadwood-reblooms-bed-map', (kind: string, mushroomBed?: MushroomBed) => {
    const countryside = maplebirch.get('Countryside');
    if (!countryside || (kind !== 'berries' && kind !== 'mushrooms')) return;
    const beds = kind === 'mushrooms' ? (mushroomBed ?? countryside.mushrooms) : countryside.berries;
    if (beds.available) return new BedView(countryside, kind, beds).root;
  });

  // 原版采摘、入库和神殿帮工都可以留种。花园摘的水果不进玩家库存。
  for (const name of ['tending_pick', 'tending_give', 'tending_text'] as const) {
    maplebirch.tool.wrap(name, function (next) {
      const garden = name === 'tending_text';
      const type = garden ? T.fruit : this.args[0];
      const before = typeof type === 'string' && !garden ? (V.foodstuff?.[type]?.amount ?? 0) : 0;
      const result = next();
      if (typeof type !== 'string' || (garden ? maplebirch.passage.title !== 'Temple Garden Work' : (V.foodstuff?.[type]?.amount ?? 0) <= before)) return result;
      const countryside = maplebirch.get('Countryside');
      if (!countryside) return result;
      let notice: string;
      const seed = type === 'blood_lemon' ? 'lemon' : type;
      if (countryside.orchard.discover(seed, 'fruit')) {
        notice = lanSwitch(' You save the seeds for the orchard.', ` 你留下了${species[seed as OrchardSpecies].name[1]}种子。`);
      } else if (countryside.berries.discover(type)) {
        notice = lanSwitch(' You save the seeds for the berry beds.', ' 你留了些种子，可以带去浆果畦。');
      } else if (name === 'tending_pick' && type === 'mushroom' && countryside.mushrooms.discover()) {
        notice = lanSwitch(' You make a note of where the mushrooms grew.', ' 你留意了一下这丛蘑菇长在什么地方。');
      } else return result;
      const text = document.createElement('span');
      text.className = 'gold';
      text.textContent = notice;
      this.output.append(text);
      return result;
    });
  }
}
