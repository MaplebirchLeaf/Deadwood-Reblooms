// ./src/scripts/VanillaPlus.ts

import Beauty from './VanillaPlus/Beauty';
import Deviancy from './VanillaPlus/Deviancy';
import DivineTransformations from './VanillaPlus/DivineTransformations';
import Exhibitionism from './VanillaPlus/Exhibitionism';
import HandGrip from './VanillaPlus/HandGrip';
import HermEjaculation from './VanillaPlus/HermEjaculation';
import NPCDoublePenetration from './VanillaPlus/NPCDoublePenetration';
import OrphanEvents from './VanillaPlus/OrphanEvents';
import PenisSize from './VanillaPlus/PenisSize';
import Physique from './VanillaPlus/Physique';
import Promiscuity from './VanillaPlus/Promiscuity';
import Trinity from './VanillaPlus/Trinity';
import VirginityRestoration from './VanillaPlus/VirginityRestoration';
import Willpower from './VanillaPlus/Willpower';

export default function (maplebirch: typeof window.maplebirch) {
  'use strict';

  const { macro } = maplebirch.tool;
  macro.create('lwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -1, 'lblue'));
  macro.create('llwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -2, 'lblue'));
  macro.create('lllwillpower', () => macro.statChange(`${lanSwitch('Willpower', '意志')}`, -3, 'lblue'));

  for (const boost of maplebirch.get('VanillaPlus')!.boosts) {
    maplebirch.tool.patch.featBoosts.add('deadwood-' + boost.attribute, {
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:' + boost.attribute + ':name'),
      required: [boost.feat],
      cost: boost.cost,
      max: 1,
      missing: () => lanSwitch('Unlock this boost by obtaining the "{feat}" feat.', '获得【{feat}】成就后解锁这项加成。').replace('{feat}', setup.feats[boost.feat].title),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:' + boost.attribute + ':text'),
      upgrade: () => lanSwitch('Start the game with this trait and its attribute limit already broken.', '开局时获得这项特质，并突破对应属性的上限。'),
      effect: `<<deadwood-feat-boost-apply '${boost.attribute}'>>`
    });
  }
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Attitudes': [{ src: '<<if $attitudesControl.unlockHypnosis>>', applybefore: '<<deadwood-reblooms-trait-attitudes>>\n\t\t\t', expected: 1 }],
      'Gwylan Widgets': [{ src: '<<gwylanOptionsService>>', applyafter: '\n\t\t\t<<deadwood-ghostbrew-lesson-link>>', expected: 1 }],
      'Widgets Journal': [
        {
          // DoLX 自带两种菇酒的教授场景，原版只由本模组教授幽灵菇酒。
          srcmatchgroup: /<<if ((?:setup\.foodstuff\[_foodstuffKeys\[_i\]\]|_recipeItem)\.recipe) and \1\.difficulty lt 5>>(?:[ \t]+\/\*[^\r\n]*?\*\/)?/g,
          to: '<<if $1 and ($1.difficulty lt 5 or _foodstuffKeys[_i] is "ghostbrew" or (_foodstuffKeys[_i] is "wolfbrew" and Story.has("Gwylan Brewing Lesson")) or $foodstuff[_foodstuffKeys[_i]]?.knows_recipe)>>',
          expected: 2
        }
      ]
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
  VirginityRestoration(maplebirch);

  maplebirch.tool.patch.traits.add(
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:sadomasochist:name'),
      colour: 'def',
      has: () => maplebirch.get('VanillaPlus')!.sadomasochist,
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:sadomasochist:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:willpower:name'),
      colour: 'gold',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('willpower'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:willpower:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:physique:name'),
      colour: 'gold',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('physique'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:physique:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:beauty:name'),
      colour: 'gold',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('beauty'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:beauty:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:exhibitionism:name'),
      colour: 'lustful',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('exhibitionism'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:exhibitionism:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:deviancy:name'),
      colour: 'lustful',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('deviancy'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:deviancy:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:promiscuity:name'),
      colour: 'lustful',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('promiscuity'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:promiscuity:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:incorrigible:name'),
      colour: 'silver',
      has: () => maplebirch.get('VanillaPlus')!.unlocked('incorrigible'),
      text: () => maplebirch.t('deadwood-reblooms:VanillaPlus:traits:incorrigible:text')
    }
  );
}
