export default function Donations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-temple-donation-links'], passage: 'Temple Jordan' },
    { widget: [-1, 'deadwood-reblooms-temple-donation-progress'], passage: 'Soup Kitchen' },
    { widget: [-1, 'deadwood-reblooms-finance-donations-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-hospital-donation-link'], passage: 'Hospital Foyer' }
  );
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { passage: 'Bathroom', widget: 'deadwood-reblooms-orphanage-towels' },
    { passage: 'Bath Finish', widget: 'deadwood-reblooms-orphanage-towels' },
    { passage: 'Hospital Bed', widget: 'deadwood-reblooms-hospital-monitor' }
  );
  maplebirch.tool.inject({
    locationPassage: {
      'Soup Kitchen Work': [{ src: '<<pubfameComplete "river">>', applybefore: '<<deadwood-reblooms-temple-shift>>', expected: 1 }],
      "Head's Office": [{ srcmatch: /<br>(?=\s*<<getouticon>>[^\n]*\$daily\.leighton\.pcWastedTime to true>>)/, applybefore: '<<deadwood-reblooms-school-donation-office>>', expected: 1 }],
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
      'School Library': [{ src: '<<kylarLibrary>>', applyafter: '\n\t\t<<deadwood-reblooms-school-library>>', expected: 1 }],
      "Doctor Harper's Office": [
        {
          srcmatch: /<<cleareventpool>>(?=\s*<<if \$harper\.appointments\.lastType isnot ["']hypnosis["']>>)/,
          applybefore: '<<deadwood-reblooms-harper-revisit>>',
          expected: 1
        }
      ]
    }
  });
}
