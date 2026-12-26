import Tsukihan from './Shrine/Tsukihan';

export default function Shrine(core: typeof maplebirch): void {
  Tsukihan(core);
  const { location } = core.tool.patch;
  location.add('forest_raven_shrine', { parent: 'forest', outside: true });
  location.add('raven_shrine_house', { parent: 'forest_raven_shrine', outside: false });
  core.tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-raven-shrine-skill');
  const { shrine } = core.get('MoreTransformations')!;
  core.tool.macro.after(
    'lessonEnd',
    function () {
      if (this.args[1] !== 'sleep') shrine.fulfil('study');
    },
    ':storyinit'
  );
  // 原版地块也能还丰收愿。神社的采摘次数仍只算与月羽一同摘果。
  core.tool.macro.after(
    'tending_harvest',
    function () {
      if (V.tendingvars.harvest_amount > 0 && ['fruit', 'vegetable'].includes(setup.foodstuff[this.args[0].plant].category)) shrine.fulfil('harvest');
    },
    ':storyinit'
  );
  core.tool.macro.before('gwylanOptionsRequest', function () {
    if (core.passage.title === 'Gwylan Talk Shop') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raven-shrine-gwylan-link>>');
  });
  location.configure('forest_raven_shrine', {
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
  location.configure('raven_shrine_house', { customMapping: () => 'forest_raven_shrine' });
}
