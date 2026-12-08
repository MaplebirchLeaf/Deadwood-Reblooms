import Beauty from './Breakthroughs/Beauty';
import Deviancy from './Breakthroughs/Deviancy';
import DivineTransformations from './Breakthroughs/DivineTransformations';
import Exhibitionism from './Breakthroughs/Exhibitionism';
import HandGrip from './Breakthroughs/HandGrip';
import HermEjaculation from './Breakthroughs/HermEjaculation';
import NPCDoublePenetration from './Breakthroughs/NPCDoublePenetration';
import OrphanEvents from './Breakthroughs/OrphanEvents';
import PenisSize from './Breakthroughs/PenisSize';
import Physique from './Breakthroughs/Physique';
import Promiscuity from './Breakthroughs/Promiscuity';
import Trinity from './Breakthroughs/Trinity';
import Willpower from './Breakthroughs/Willpower';

export default function (maplebirch: typeof window.maplebirch) {
  'use strict';

  const { macro } = maplebirch.tool;
  macro.create('lwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -1, 'lblue'));
  macro.create('llwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -2, 'lblue'));
  macro.create('lllwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -3, 'lblue'));

  maplebirch.tool.wrap(
    'endcombat',
    function (next) {
      const result = next();
      const breakthroughs = maplebirch.get('Breakthroughs');
      if (breakthroughs && V.Breakthroughs) {
        breakthroughs.willpower.reset();
        V.Breakthroughs.physique.break_used = false;
      }
      return result;
    },
    'storyinit'
  );

  for (const boost of maplebirch.get('Breakthroughs')!.boosts) {
    maplebirch.tool.patch.featBoosts.add('deadwood-reblooms-' + boost.attribute, {
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:' + boost.attribute + ':name'),
      required: [boost.feat],
      cost: boost.cost,
      max: 1,
      missing: () => lanSwitch('Unlock this boost by obtaining the "{feat}" feat.', '获得【{feat}】成就后解锁这项加成。').replace('{feat}', setup.feats[boost.feat].title),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:' + boost.attribute + ':text'),
      upgrade: () => lanSwitch('Start the game with this trait and its attribute limit already broken.', '开局时获得这项特质，并突破对应属性的上限。'),
      effect: `<<deadwood-reblooms-feat-boost-apply '${boost.attribute}'>>`
    });
  }
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Attitudes': [{ src: '<<if $attitudesControl.unlockHypnosis>>', applybefore: '<<deadwood-reblooms-trait-attitudes>>\n\t\t\t', expected: 1 }]
    }
  });

  maplebirch.tool.addTo('DegreesBonusDisplay', 'deadwood-reblooms-characteristics-degrees-display');
  Beauty(maplebirch);
  Deviancy(maplebirch);
  DivineTransformations(maplebirch);
  Trinity(maplebirch);
  Exhibitionism(maplebirch);
  HandGrip(maplebirch);
  HermEjaculation(maplebirch);
  NPCDoublePenetration(maplebirch);
  OrphanEvents(maplebirch);
  PenisSize(maplebirch);
  Physique(maplebirch);
  Promiscuity(maplebirch);
  Willpower(maplebirch);
}
