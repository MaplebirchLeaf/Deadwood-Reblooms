export default function BlackWolf(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    locationPassage: {
      'Wolf Cave': [
        {
          srcmatch: /<<link \[\[[^\]\r\n]+\|Wolf Cave Settings\]\]>>/,
          applybefore: '<<deadwood-reblooms-blackwolf-cave-link>>\n\t',
          expected: 1
        }
      ],
      'Wolf Cave Clearing': [
        {
          srcmatch: /<<wolfcaveicon "inside">><<link \[\[[^\]\r\n]+\|Wolf Cave\]\]>>/,
          applybefore: '<<deadwood-reblooms-blackwolf-clearing-link>>\n\t',
          expected: 1
        }
      ]
    }
  });
}
