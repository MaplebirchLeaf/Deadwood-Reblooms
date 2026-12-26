export default function Coins(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-coin-cave-link', passage: 'Island' });
  const { coins } = core.get('MoreTransformations')!.undead;
  // 原版靠岸已处理衣物和航程，只在约好探洞时更换上岸剧情。
  core.dynamic.State.add('gate', 'deadwood-reblooms-coin-voyage-arrival', {
    extra: { passage: ['Pirate End'] },
    cond: () => {
      const { voyage, together } = V.MoreTransformations.treasure;
      return voyage && !together && coins.ready && !V.combat;
    },
    forceExit: true,
    output: 'deadwood-reblooms-coin-voyage-arrival'
  });
  core.dynamic.State.add('append', 'deadwood-reblooms-coin-voyage-cancel', {
    extra: { passage: ['Pirate Return', 'Pirate Zephyr Island Ask'] },
    cond: () => coins.ready && !V.combat,
    action: () => {
      const cave = V.MoreTransformations.treasure;
      if (cave.voyage && !cave.together) cave.voyage = false;
    }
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
    parts: {},
    sidebar(nnpc) {
      nnpc.skin_type = 'wraith';
      nnpc.tan = 0;
    }
  });
}
