import Phone from './Countryside/Phone';
import Brewing from './Countryside/Brewing';
import Kitchen from './Countryside/Kitchen';
import LakeMason from './Countryside/LakeMason';
import Orchard from './Countryside/Orchard';
import Planting from './Countryside/Planting';

export default function Countryside(maplebirch: typeof window.maplebirch): void {
  Phone(maplebirch);
  Kitchen(maplebirch);
  Orchard(maplebirch);
  Planting(maplebirch);
  Brewing(maplebirch);
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-eden-range-link', passage: ['Eden Shoot', 'Eden Shoot First Focus', 'Eden Shoot Focus'] },
    { widget: 'deadwood-reblooms-eden-hunt-return', passage: 'Eden Hunt 3' }
  );
  maplebirch.tool.inject({
    locationPassage: {
      'Ocean Breeze': [
        {
          src: '<<if Time.openingHours() and $exposed lt 1 and $daily.cafeEaten',
          applybefore: '<<deadwood-reblooms-cafe-supply-link>>\n',
          expected: 1
        }
      ],
      'Farm Work': [
        {
          srcmatch: /<<gardenicon\s+["']plot["']>>(?=\s*<<link\s+\[\[[^\]\r\n]*\|Farm Fields\]\]>>)/,
          applybefore: '<<deadwood-reblooms-planting-links>>',
          expected: 1
        }
      ],
      'Cabin Eden Actions': [
        {
          srcmatch: /<<getouticon>><<link \[\[[^\]\r\n]+\|Eden Cabin\]\]>>(?=<<endevent>>)/,
          applybefore: '<<deadwood-reblooms-eden-cabin-acts>>\n',
          expected: 1
        }
      ]
    }
  });
  // 操作回执只随这次页面绘制显示，切换地点或读档时不再使用。
  maplebirch.on(':passagedisplay', () => {
    const countryside = maplebirch.get('Countryside');
    if (!countryside) return;
    countryside.orchard.notice = undefined;
    countryside.apiary.notice = 0;
    for (const apiary of Object.values(countryside.homeApiaries)) apiary.notice = 0;
  });
  LakeMason(maplebirch);
}
