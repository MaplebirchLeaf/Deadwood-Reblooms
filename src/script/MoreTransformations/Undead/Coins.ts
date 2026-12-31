export default function Coins(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-coin-cave-link', passage: 'Island' });
  const { undead } = core.get('MoreTransformations')!;
  const { coins } = undead;
  // 原版靠岸已处理衣物和航程，只在约好探洞时更换上岸剧情。
  core.dynamic.State.add('gate', 'deadwood-reblooms-coin-voyage-arrival', {
    extra: { passage: ['Pirate End'] },
    cond: () => {
      const { voyage, together } = V.MoreTransformations.treasure;
      return !!voyage && !together && V.passagePrev === 'Pirate Deck' && coins.ready && !V.combat;
    },
    forceExit: true,
    output: 'deadwood-reblooms-coin-voyage-arrival'
  });
  // 选舱、登船时地点尚未切换。靠岸时原版刚清掉倒计时，等玩家决定要不要下船。
  core.dynamic.State.add('append', 'deadwood-reblooms-coin-voyage', {
    extra: { exclude: ['Smuggler Pub Zephyr', 'Pirate Smuggler Entrance', 'Pirate Smuggler Entrance 2', 'Pirate Smuggler Entrance 3', 'Pirate End'] },
    cond: () => !!V.MoreTransformations.treasure.voyage && !V.statFreeze && !V.replayScene && !V.frozenValues,
    action: () => coins.sail()
  });
  core.tool.inject({
    locationPassage: {
      // 等原版岸线与各处地标依次发现后，再进入本次海岸探索的分支。
      'Island Explore': [
        {
          src: '<<island_events_shore>>',
          applyafter: "\n<<elseif maplebirch.get('MoreTransformations').undead.coins.discover>><<deadwood-reblooms-coin-cave-discover>>",
          expected: 1
        }
      ]
    }
  });

  // 使用框架的 NPC 转化存档，渲染时覆盖肤色，解除后自然回到当次模型的原配色。
  core.npc.Transformation.add('Zephyr', 'undead', {
    levels: [1],
    type: 'undead',
    sidebar(nnpc) {
      if (undead.moonlight) nnpc.skin_type = 'wraith';
    }
  });
}
