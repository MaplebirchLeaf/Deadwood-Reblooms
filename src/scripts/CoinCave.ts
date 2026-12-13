export default function CoinCave(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-coin-cave-link', passage: 'Island' });
  maplebirch.dynamic.regStateEvent('append', 'deadwood-reblooms-coin-voyage-cancel', {
    extra: { passage: ['Pirate Return', 'Pirate Zephyr Island Ask'] },
    cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues && !V.possessed && !V.combat && !V.nextPassage && !V.nextPassageCheck,
    action: () => {
      const cave = V.MoreTransformations?.treasure;
      if (cave?.voyage && !cave.together) cave.voyage = false;
    }
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Island Explore': [{ src: '<<if $island.explore_count gte 100', applybefore: '<<deadwood-reblooms-coin-cave-discover>><<if _coin_discovered>><<exit>><</if>>\n', expected: 1 }],
      Museum: [{ src: '<<museumtalk>>', applybefore: '<<deadwood-reblooms-coin-museum-link>>\n', expected: 1 }],
      'Pirate Deck': [
        {
          srcmatch: /<<link \[\[([^\]|]+)\|Pirate End\]\]>>([\s\S]*?)<<\/link>>/,
          to: '<<lanLink "$1" `V.MoreTransformations?.treasure?.voyage ? "Deadwood Reblooms Coin Voyage Arrival" : "Pirate End"`>>$2<</lanLink>>',
          expected: 1
        }
      ]
    }
  });

  // 使用框架的 NPC 转化存档，渲染时覆盖肤色，解除后自然回到当次模型的原配色。
  maplebirch.npc.Transformation.add('Zephyr', 'undead', {
    levels: [1],
    type: 'undead',
    parts: {},
    sidebar(nnpc) {
      nnpc.skin_type = 'wraith';
      nnpc.tan = 0;
    }
  });
}
