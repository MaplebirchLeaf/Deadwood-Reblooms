export default function Donations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-temple-donation-links'], passage: 'Temple Jordan' },
    { widget: [-1, 'deadwood-reblooms-temple-donation-progress'], passage: 'Soup Kitchen' },
    { widget: [-1, 'deadwood-reblooms-finance-donations-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-hospital-donation-link'], passage: 'Hospital Foyer' }
  );
  maplebirch.tool.inject({
    locationPassage: {
      Hallways: [
        // 放学后有留堂时，普通学生看不到办公室入口。
        { srcmatch: /<<schoolicon "headdesk">>(?=<<link \[\[[^|\n]+\|School Detention\]\]>>)/, applybefore: '<<deadwood-reblooms-school-donation-review-link>>', expected: 1 }
      ],
      'Science Lesson': [
        {
          srcmatch: /<<scienceicon>>(?=<<link \[\[[^\]\n]+\|Science Lesson Focus\]\]>>)/,
          applybefore: '<<deadwood-reblooms-school-donation-classroom>>',
          expected: 1
        }
      ],
      'School Library': [{ src: '<<kylarLibrary>>', applyafter: '\n\t\t<<deadwood-reblooms-school-donation-school>>', expected: 1 }],
      "Doctor Harper's Office": [
        {
          srcmatch: /<<cleareventpool>>(?=\s*<<if \$harper_appointments\.last isnot ["']hypnosis["']>>)/,
          applybefore: '<<deadwood-reblooms-harper-revisit>>',
          expected: 1
        }
      ]
    }
  });
  for (const [fund, passage, output] of [
    ['temple', ['Temple', 'Soup Kitchen'], 'deadwood-reblooms-temple-donation-supplies'],
    ['hospital', ['Hospital Foyer'], 'deadwood-reblooms-hospital-donation-supplies']
  ] as const) {
    maplebirch.dynamic.regStateEvent('append', `:deadwood-reblooms-${fund}-donation-supplies`, {
      extra: { passage: [...passage] },
      cond: () => {
        if (V.replayScene || V.statFreeze || V.combat || V.possessed || V.nextPassageCheck) return false;
        const aid = maplebirch.get('Finance')?.donations.aid;
        return (fund === 'temple' && V.passage === 'Soup Kitchen' ? aid?.foodArrived : aid?.ready(fund)) === true;
      },
      output
    });
  }
}
