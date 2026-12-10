export default function CrossEvents(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    locationPassage: {
      Hallways: [
        {
          srcmatch: /<<lockericon>><<link \[\[[^\]\n]+\|School Lockers]]>/,
          applybefore: '<<deadwood-reblooms-school-cross-hallways>>',
          expected: 1
        }
      ],
      Canteen: [
        {
          srcmatch: /<<getouticon>><<link \[\[[^\]\n]+\|Hallways]]>><<pass 1>><<\/link>>/,
          applybefore: '<<deadwood-reblooms-school-cross-canteen>>\n\t\t',
          expected: 1
        }
      ],
      'School Rear Courtyard': [
        {
          srcmatch: /<<entranceicon>><<link \[\[[^\]\n]+\|Hallways]]>><<pass 1>><<\/link>>/,
          applybefore: '<<deadwood-reblooms-school-cross-courtyard>>\n\t\t\t',
          expected: 1
        }
      ]
    }
  });
}
