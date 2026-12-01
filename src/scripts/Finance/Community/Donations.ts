export default function Donations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-finance-donations-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-school-donation-review-link'], passage: 'Hallways' },
    { widget: [-1, 'deadwood-reblooms-school-donation-visit-link'], passage: 'Hallways' },
    { widget: [-1, 'deadwood-reblooms-hospital-donation-link'], passage: 'Hospital Foyer' }
  );
  // 只接入校长正常办公的离开选项，不依赖其余分支的图标数量。
  maplebirch.tool.inject({
    locationPassage: {
      "Head's Office": [
        {
          srcmatch: /<<getouticon>><<link \[\[[^\]\n]+\|Hallways]]>>(?=<<endevent>><<pass 1>><<set \$daily\.school\.headInterrupted to 1>>)/,
          applybefore: '<<deadwood-reblooms-school-donation-office>>',
          expected: 1
        }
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
      ],
      'Soup Kitchen': [{ src: '<<kitchenicon "pot-clean">>', applybefore: '<<deadwood-reblooms-temple-donation-progress>>', expected: 1 }],
      'Temple Jordan': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-donation-links>>', expected: 1 }]
    }
  });
  for (const [fund, passage, output] of [
    ['temple', ['Temple', 'Soup Kitchen'], 'deadwood-reblooms-temple-donation-supplies'],
    ['hospital', ['Hospital Foyer'], 'deadwood-reblooms-hospital-donation-supplies'],
    ['orphanage', ['Orphanage'], 'deadwood-reblooms-orphanage-donation-hall']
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
