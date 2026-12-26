export default function Allowance(core: typeof maplebirch): void {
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
