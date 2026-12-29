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

  // 告白与巷口的答复没有原版记忆。花园里说过的话随当次绑架走，离庄方式仍读 badEndStats。
  const replies: Record<string, string> = {
    'Kylar Orphanage Cuddle Berate': 'Berate',
    'Kylar Orphanage Cuddle Ignore': 'Ignore',
    'Kylar Orphanage Cuddle Kiss': 'Kiss',
    'Street Kylar Refuse': 'Refuse',
    'Street Kylar Refuse 2': 'Knife',
    'Street Kylar Forgive': 'Forgive',
    'Street Kylar Punish': 'Punish',
    'Kylar Abduction Free Reassure': 'Reassure',
    'Kylar Abduction Free Rescue Reassure': 'Reassure',
    'Kylar Abduction Free Mock': 'Mock',
    'Kylar Abduction Free Rescue Mock': 'Mock'
  };
  maplebirch.dynamic.State.add('append', ':deadwood-reblooms-kylar-replies', {
    extra: { passage: Object.keys(replies) },
    cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues && !V.nextPassage && !V.nextPassageCheck,
    action: () => {
      const passage = maplebirch.SugarCube.State.passage;
      const memory = maplebirch.npc.memory('Kylar');
      if (passage.startsWith('Kylar Abduction')) {
        const stay = V.badEndStats.last();
        if (stay?.source === 'Kylar Abduction' && !stay.trackedEnd) memory.record('deadwood-reblooms:parting', replies[passage], stay.trackedStart);
      } else {
        const key = passage.startsWith('Street') ? 'deadwood-reblooms:alley' : 'deadwood-reblooms:confession';
        memory.record(key, replies[passage], passage + Time.date.timeStamp);
      }
    }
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
