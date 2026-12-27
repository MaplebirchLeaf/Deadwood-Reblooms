export default function Kylar(maplebirch: typeof window.maplebirch): void {
  maplebirch.get('Breakthroughs')?.mirrors.register('kylar', {
    name: ["Kylar's mirror", '凯拉尔的镜子'],
    link: ["Climb through Kylar's mirror", '从凯拉尔的镜子爬出去'],
    exit: 'Deadwood Reblooms Deviancy Mirror Kylar',
    available: () => maplebirch.get('Romance')!.kylar.atManor && maplebirch.npc.memory('Kylar').has('deadwood-reblooms:stay') && isLoveInterest('Kylar')
  });
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-kylar-school-link', passage: 'Kylar Chat' },
    { widget: 'deadwood-reblooms-kylar-bedroom-links', passage: 'Manor Kylar Room' },
    { widget: 'deadwood-reblooms-kylar-kitchen-link', passage: 'Manor Kitchen' },
    { widget: 'deadwood-reblooms-kylar-yard-link', passage: 'Manor Garden' },
    { widget: 'deadwood-reblooms-kylar-sketch-link', passage: 'Kylar Park' },
    { widget: 'deadwood-reblooms-kylar-prison-link', passage: 'Prison Kylar' }
  );

  maplebirch.tool.addTo('Header', {
    widget: 'deadwood-reblooms-kylar-followed',
    match: /^Kylar Stalking Reversal (?:Decline|Beckon Leave|Hide Confront Scold|(?:Beckon|Hide Confront) (?:Praise|Tease(?: Stop)?))$/
  });

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Wardrobe': [
        {
          src: '<<case "Farm Wardrobe">>',
          applybefore: '<<case "Deadwood Reblooms Kylar Wardrobe">>\n\t\t\t<<deadwood-reblooms-kylar-wardrobe-exit>>\n\t\t',
          expected: 1
        }
      ]
    }
  });
}
