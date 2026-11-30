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
      'Soup Kitchen': [{ src: '<<kitchenicon "pot-clean">>', applybefore: '<<deadwood-reblooms-temple-donation-progress>>', expected: 1 }],
      'Temple Jordan': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-donation-links>>', expected: 1 }]
    }
  });
  // 已渲染的正常图书馆场景追加项目成果，原版昏厥、对峙等导航仍有优先权。
  maplebirch.dynamic.regStateEvent('append', ':deadwood-reblooms-school-donation-supplies', {
    extra: { passage: ['School Library'] },
    cond: () => !V.replayScene && !V.statFreeze && !V.combat && !V.possessed && !V.nextPassageCheck && maplebirch.get('Finance')?.donations.school.ready === true,
    output: 'deadwood-reblooms-school-donation-school'
  });
  for (const [fund, passage, output] of [
    ['temple', ['Temple', 'Soup Kitchen'], 'deadwood-reblooms-temple-donation-supplies'],
    ['hospital', ['Hospital Foyer'], 'deadwood-reblooms-hospital-donation-supplies'],
    ['orphanage', ['Orphanage'], 'deadwood-reblooms-orphanage-donation-hall']
  ] as const) {
    maplebirch.dynamic.regStateEvent('append', `:deadwood-reblooms-${fund}-donation-supplies`, {
      extra: { passage: [...passage] },
      cond: () => !V.replayScene && !V.statFreeze && !V.combat && !V.possessed && !V.nextPassageCheck && maplebirch.get('Finance')?.donations.aid.ready(fund) === true,
      output
    });
  }
}
