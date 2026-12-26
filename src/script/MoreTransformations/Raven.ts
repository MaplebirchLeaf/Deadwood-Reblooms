import Combat from './Raven/Combat';
import Shrine from './Shrine';

export default function Raven(core: typeof maplebirch): void {
  Combat(core);
  Shrine(core);
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-raven-link', passage: 'Churchyard' });
  core.tool.macro.before('forestdeeper', function () {
    if (core.passage.title === 'Forest') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raven-shrine-path>>');
  });
  core.tool.inject({
    locationPassage: {
      Forest: [{ src: '<<if $forest gte 10 and $forest lte 14>>', applyafter: '\n\t\t<<deadwood-reblooms-raven-link>>', expected: 1 }],
      Park: [
        {
          src: '<<if $leftleg is "bound" or $rightleg is "bound">>',
          applybefore: '<<icon "raven-shrine/bench.png">><<lanLink ["Sit on a park bench", "到公园长椅上坐坐"] "Deadwood Reblooms Park Bench">><</lanLink>><br>\n',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Forest': [
        {
          src: '<<addinlineevent "safeforest_easytrail" 0.33>>',
          applybefore: '<<deadwood-reblooms-raven-events>>\n\t',
          expected: 1
        }
      ]
    }
  });
}
