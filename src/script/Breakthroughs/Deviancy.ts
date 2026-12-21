import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Deviancy(maplebirch: MaplebirchCore): void {
  maplebirch.char.transformation.coexistConditions.push(() => V.Breakthroughs?.traits.deviancy === true);

  const { mirrors } = maplebirch.get('Breakthroughs')!;
  mirrors.register('home', {
    source: 'Eerie Mirror',
    before: '<<crimeicon "mark">>',
    discover: ['Mirror'],
    name: ['your bedroom mirror', '卧室的镜子'],
    link: ['Climb through the bedroom mirror', '从卧室镜子爬出去'],
    exit: 'Deadwood Reblooms Deviancy Mirror Home'
  });
  mirrors.register('farm', {
    source: 'Farm Mirror',
    name: ['the farm mirror', '农场的镜子'],
    link: ['Climb through the farm mirror', '从农场镜子爬出去'],
    exit: 'Deadwood Reblooms Deviancy Mirror Farm'
  });
  mirrors.register('tower', {
    source: 'Bird Tower Mirror',
    name: ['the tower mirror', '高塔的镜子'],
    link: ['Climb through the tower mirror', '从高塔的镜子爬出去'],
    exit: 'Deadwood Reblooms Deviancy Mirror Tower'
  });
  mirrors.register('temple', {
    source: 'Temple Mirror',
    before: '<<mirror ',
    name: ['the temple mirror', '神殿宿舍的镜子'],
    link: ['Climb through the temple mirror', '从神殿宿舍的镜子爬出去'],
    exit: 'Deadwood Reblooms Deviancy Mirror Temple'
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Tentacle Plains': [{ src: '<<if $tentnorth is 0 and $tenteast is 0>>', applybefore: '<<deadwood-reblooms-mirror-exits>>\n\t', expected: 1 }]
    }
  });
}
