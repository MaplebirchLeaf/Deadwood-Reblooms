import Traits from './Breakthroughs/Traits';
import Cheats from './Breakthroughs/Cheats';
import Growth from './Breakthroughs/Growth';
import Beauty from './Breakthroughs/Beauty';
import Deviancy from './Breakthroughs/Deviancy';
import Trinity from './Breakthroughs/Trinity';
import Exhibitionism from './Breakthroughs/Exhibitionism';
import PenisSize from './Breakthroughs/PenisSize';
import Physique from './Breakthroughs/Physique';
import Promiscuity from './Breakthroughs/Promiscuity';
import Willpower from './Breakthroughs/Willpower';

export default function (maplebirch: typeof window.maplebirch) {
  Traits(maplebirch);
  Cheats(maplebirch);
  const { macro } = maplebirch.tool;
  const breakthroughs = maplebirch.get('Breakthroughs')!;
  macro.before(
    'endcombat',
    () => {
      const { grip, doublePenetration } = breakthroughs.promiscuity;
      grip.clear('left');
      grip.clear('right');
      doublePenetration.clear();
    },
    ':storyinit'
  );
  macro.after(
    'endcombat',
    () => {
      breakthroughs.willpower.reset();
      V.Breakthroughs.physique.break_used = false;
      V.Breakthroughs.trinity.expunge_used = false;
      V.Breakthroughs.promiscuity.leg_lock = [];
      V.Breakthroughs.promiscuity.bottom_target = null;
    },
    ':storyinit'
  );

  for (const id of breakthroughs.attributes) {
    const { reward } = breakthroughs.progress[id];
    maplebirch.tool.patch.featBoosts.add('deadwood-reblooms-' + id, {
      name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:' + id + ':name'),
      required: [reward],
      cost: 60,
      missing: () => lanSwitch('Unlock this boost by obtaining the "{feat}" feat.', '获得【{feat}】成就后解锁这项加成。').replace('{feat}', setup.feats[reward].title),
      text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:traits:' + id + ':text'),
      upgrade: () => lanSwitch('Start the game with this trait and its attribute limit already broken.', '开局时获得这项特质，并突破对应属性的上限。'),
      effect: `<<set $Breakthroughs.lock.${id} to true, $Breakthroughs.traits.${id} to true>>`
    });
  }
  const events = ['doctor', 'judge', 'masturbation', 'erection'];
  const cases = events.map((event, i) => `<<case ${16 + i}>><<deadwood-reblooms-orphan-event "${event}">>`);
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Home Events': [
        {
          src: 'random(1, 15)>>',
          to: `random(1, ${15 + events.length})>>${cases.join('')}`,
          expected: 1
        }
      ],
      'Widgets Attitudes': [{ src: '<<if $attitudesControl.unlockHypnosis>>', applybefore: '<<deadwood-reblooms-breakthrough-attitudes>>\n\t\t\t', expected: 1 }]
    }
  });

  maplebirch.tool.addTo('DegreesBonusDisplay', 'deadwood-reblooms-breakthrough-degrees');
  Growth(maplebirch);
  Beauty(maplebirch);
  Deviancy(maplebirch);
  Trinity(maplebirch);
  Exhibitionism(maplebirch);
  PenisSize(maplebirch);
  Physique(maplebirch);
  Promiscuity(maplebirch);
  Willpower(maplebirch);
}
