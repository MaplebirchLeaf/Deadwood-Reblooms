import Tsukihan from './Shrine/Tsukihan';

export default function Shrine(core: typeof maplebirch): void {
  Tsukihan(core);
  core.tool.onInit(() => {
    setup.addlocation('forest_raven_shrine').parent('forest').location().outside().build();
    setup.addlocation('raven_shrine_house').parent('forest_raven_shrine').location().build();
  });
  core.tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-raven-shrine-skill');
  core.tool.macro.after(
    'lessonEnd',
    function () {
      if (this.args[1] !== 'sleep' && V.MoreTransformations.shrine.wish.kind === 'study') core.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-raven-shrine-wish-progress "study">>');
    },
    ':storyinit'
  );
  core.tool.macro.before('gwylanOptionsRequest', function () {
    if (core.passage.title === 'Gwylan Talk Shop') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raven-shrine-gwylan-link>>');
  });
  core.tool.patch.location.configure('forest_raven_shrine', {
    folder: 'forest_raven_shrine',
    base: {
      default: { condition: () => !Weather.isSnow, image: 'base.png' },
      snow: { condition: () => Weather.isSnow, image: 'snow.png' }
    },
    emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#fbff86dd', size: 4, intensity: 0.8 },
    weather: {
      fogDistributionCurve: 1,
      rainSplashEnabled: true,
      fogEnabled: true,
      groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
    }
  });
  core.tool.patch.location.configure('raven_shrine_house', { customMapping: () => 'forest_raven_shrine' });
}
