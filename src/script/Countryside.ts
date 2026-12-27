import Brewing from './Countryside/Brewing';
import Eden from './Countryside/Eden';
import Kitchen from './Countryside/Kitchen';
import LakeMason from './Countryside/LakeMason';
import Orchard from './Countryside/Orchard';
import Planting from './Countryside/Planting';

export default function Countryside(core: typeof maplebirch): void {
  Eden(core);
  Kitchen(core);
  LakeMason(core);
  Orchard(core);
  Planting(core);
  Brewing(core);
  core.tool.addTo('Journal', 'deadwood-reblooms-countryside-journal');
  core.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-cafe-supply-link'], passage: 'Ocean Breeze' });
  const { orchard } = core.get('Countryside')!;
  core.on(':passagedisplay', () => {
    orchard.notice = undefined;
  });
}
