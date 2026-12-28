import Choir from './Temple/Choir';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  Wraith(core);
  Choir(core);
  Duties(core);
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
