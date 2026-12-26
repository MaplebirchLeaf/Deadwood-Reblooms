import Combat from './Raven/Combat';
import Shrine from './Shrine';

export default function Raven(core: typeof maplebirch): void {
  Combat(core);
  Shrine(core);
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-raven-link', passage: 'Churchyard' });
  core.tool.macro.before('forestdeeper', function () {
    if (core.passage.title === 'Forest') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raven-shrine-path>>');
  });
  // 栖木和阁楼用同一份原版梳羽记录、巢材和冷却。只补上能看见的渡鸦双翼。
  const preen = {
    srcmatch: /\$harpy gte 6(?: and \$transformationParts\.bird\.wings isnot "hidden")?(?=>>\s*<<birdicon "preen_self">>)/,
    applyafter: " or maplebirch.get('MoreTransformations')?.raven.wings",
    expected: 1
  };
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
      'Widgets Bird': [preen],
      'Widgets Home': [preen]
    }
  });
}
