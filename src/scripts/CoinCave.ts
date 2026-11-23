export default function CoinCave(maplebirch: typeof window.maplebirch): void {
  // 古董原物采用借展，归还时由温特留下翻模，普通出售不接管任务金币。
  maplebirch.tool.inject({
    locationPassage: {
      'Island Explore': [{ src: '<<if $island.explore_count gte 100', applybefore: '<<deadwood-reblooms-coin-cave-discover>><<if _coin_discovered>><<exit>><</if>>\n', expected: 1 }],
      Island: [{ src: '<<islandicon "explore">>', applybefore: '<<deadwood-reblooms-coin-cave-link>>\n', expected: 1 }],
      Museum: [{ src: '<<museumtalk>>', applybefore: '<<deadwood-reblooms-coin-museum-link>>\n', expected: 1 }],
      'Pirate Return': [{ src: '<<effects>>', applyafter: '<<deadwood-reblooms-coin-voyage-cancel>>', expected: 1 }],
      'Pirate Zephyr Island Ask': [{ src: '<<set $pirate_journey to 7>>', applybefore: '<<deadwood-reblooms-coin-voyage-cancel>>', expected: 1 }],
      'Pirate Deck': [
        {
          srcmatch: /<<link \[\[([^\]|]+)\|Pirate End\]\]>>([\s\S]*?)<<\/link>>/,
          to: '<<lanLink "$1" `V.MoreTransformations?.treasure?.voyage ? "Deadwood Reblooms Coin Voyage Arrival" : "Pirate End"`>>$2<</lanLink>>',
          expected: 1
        }
      ]
    }
  });
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-coin-journal');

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
