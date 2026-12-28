import Brewing from './Countryside/Brewing';
import Fishing from './Countryside/Fishing';
import Gifts from './Countryside/Gifts';
import Kitchen from './Countryside/Kitchen';
import Orchard from './Countryside/Orchard';
import Planting from './Countryside/Planting';
import Traits from './Countryside/Traits';

export default function Countryside(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', {
    widget: 'deadwood-reblooms-eden-daily',
    passage: ['Eden Shoot', 'Eden Shoot First Focus', 'Eden Shoot Focus', 'Eden Hunt 3', 'Eden Dinner', 'Eden Forest Search']
  });
  Fishing(core);
  Gifts(core);
  Kitchen(core);
  Orchard(core);
  Planting(core);
  Brewing(core);
  Traits(core);
  core.tool.addTo('Journal', 'deadwood-reblooms-countryside-journal');
  core.tool.addTo(
    'CustomLinkZone',
    { widget: [0, 'deadwood-reblooms-lake-mason'], passage: 'Lake Mason' },
    { widget: [-1, 'deadwood-reblooms-lake-mason'], passage: 'Mason In Pond' },
    { widget: [-1, 'deadwood-reblooms-cafe-supply-link'], passage: 'Ocean Breeze' }
  );
  const { orchard } = core.get('Countryside')!;
  core.on(':passagedisplay', () => {
    orchard.notice = undefined;
  });
}
