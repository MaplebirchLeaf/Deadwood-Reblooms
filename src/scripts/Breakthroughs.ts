// ./src/scripts/Breakthroughs.ts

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
  maplebirch.tool.addTo('Statistics', 'deadwood-reblooms-breakthrough-statistics');
  maplebirch.tool.addTo('Cheats', 'deadwood-reblooms-breakthrough-cheat-panel');

  const { macro } = maplebirch.tool;
  macro.create('lwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -1, 'lblue'));
  macro.create('llwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -2, 'lblue'));
  macro.create('lllwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -3, 'lblue'));

  for (const boost of maplebirch.get('Breakthroughs')!.boosts) {
    maplebirch.tool.patch.featBoosts.add('deadwood-' + boost.attribute, {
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

  maplebirch.tool.patch.traits.add(
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:sadomasochist:name'),
      colour: 'def',
      has: () => maplebirch.get('Breakthroughs')!.sadomasochist,
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:sadomasochist:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:willpower:name'),
      colour: 'gold',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('willpower'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:willpower:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:physique:name'),
      colour: 'gold',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('physique'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:physique:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:beauty:name'),
      colour: 'gold',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('beauty'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:beauty:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:exhibitionism:name'),
      colour: 'lustful',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('exhibitionism'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:exhibitionism:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:deviancy:name'),
      colour: 'lustful',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('deviancy'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:deviancy:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:promiscuity:name'),
      colour: 'lustful',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('promiscuity'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:promiscuity:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:incorrigible:name'),
      colour: 'silver',
      has: () => maplebirch.get('Breakthroughs')!.unlocked('incorrigible'),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:incorrigible:text')
    }
  );
}
