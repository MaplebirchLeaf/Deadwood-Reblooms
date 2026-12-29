import Choir from './Temple/Choir';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  Wraith(core);
  Choir(core);
  Duties(core);
  const { virgo } = core.get('Temple')!;
  core.tool.patch.traits.add(
    {
      title: '???',
      name: () => (virgo.sealed && V.auriga_scar === 1 ? lanSwitch('Elk-scarred', '麋鹿疤痕') : ''),
      replace: /^(?:Elk-scarred|麋鹿疤痕)$/,
      colour: 'red',
      has: true,
      text: () =>
        lanSwitch('An invisible wound hangs over your heart. Awareness increases over time. Purity decreases over time.', '一道无形的伤痕悬在你的心上。意识会随时间流逝而增长，而纯洁则逐渐消逝。')
    },
    {
      title: '???',
      colour: 'gold',
      name: () => lanSwitch('Seal of Virgo', '维戈圣印'),
      text: () =>
        lanSwitch(
          'Virgo’s seal stills the scar. It prevents daily trauma from Auriga’s scar and stops the tendrils at the temple gate from healing.',
          '维戈的印记压住了伤痕。免除奥利加伤痕造成的每日创伤，驱邪时抑制神殿门前的触手再生。'
        ),
      has: () => virgo.sealed
    }
  );
  core.tool.addTo('BeforeLinkZone', { passage: 'Skyscraper Dream 4', widget: 'deadwood-reblooms-virgo-dream' }, { passage: 'Skyscraper Fall', widget: 'deadwood-reblooms-virgo-wake' });
  core.tool.inject({
    locationPassage: Object.fromEntries(
      ['Temple Test', 'Sydney Temple Test 2'].map(passage => [
        passage,
        [
          { srcmatchgroup: /\(\$grace \* 40\)(?=>>)/g, to: "(maplebirch.get('Temple').allowance.due() / 100)", expected: 3 },
          { srcmatchgroup: /`\(\$grace \* 4000\)`/g, to: "`maplebirch.get('Temple').allowance.settle()`", expected: 3 }
        ]
      ])
    )
  });
}
