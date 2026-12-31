import traits from './DeadwoodReblooms/Traits';
import Spear from './Temple/Spear';
import Choir from './Temple/Choir';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';
import Captivity from './Temple/Captivity';

export default function Temple(core: typeof maplebirch): void {
  Spear(core);
  Wraith(core);
  Choir(core);
  Duties(core);
  Captivity(core);
  const { virgo } = core.get('Temple')!;
  const trait = traits(core, 'temple', '???');
  core.tool.patch.traits.add(trait('virgo', 'gold', () => virgo.sealed));
  core.tool.addTo('BeforeLinkZone', { passage: 'Skyscraper Fall', widget: 'deadwood-reblooms-virgo-wake' });
  core.tool.addTo('CustomLinkZone', { passage: 'Skyscraper Party 15', widget: [0, 'deadwood-reblooms-virgo-interrupt'] }, { passage: 'Temple', widget: [-1, 'deadwood-reblooms-virgo-vault'] });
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
