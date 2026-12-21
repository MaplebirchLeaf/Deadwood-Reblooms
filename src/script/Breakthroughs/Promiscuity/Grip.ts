import { targetName, text } from './Labels';

export default function Grip(maplebirch: typeof window.maplebirch) {
  const { grip } = maplebirch.get('Breakthroughs')!.promiscuity;
  const { actions } = maplebirch.combat;
  const difficulty = '<<handdifficulty>> <<if $consensual is 0>><<combatPromiscuityLabel 6>><<else>><<combatPromiscuityLabel 3>><</if>>';
  const active = () => V.combat === 1 && V.enemytype === 'man' && V.walltype !== 'front' && !V.gloryhole;

  for (const hand of ['left', 'right'] as const) {
    const id = `grip-${hand}`;
    const actionType = `${hand}action` as const;
    const value = hand === 'left' ? 'BreakthroughsGripLeft' : 'BreakthroughsGripRight';
    const free = () => grip.target(hand) == null;
    const keep = () => active() && !free();
    actions.reg(
      {
        id,
        actionType,
        cond: () => active() && T[`${hand}Options`] === 'free' && free() && grip.canGrip(V[`${hand}target`]),
        display: () => text('grip:action:grip', { name: targetName(V[`${hand}target`]) }),
        value: () => value,
        color: 'brat',
        difficulty,
        effect: `<<deadwood-reblooms-grip "${hand}" "start">>`
      },
      {
        id: `${id}-keep`,
        actionType,
        cond: keep,
        display: () => text(V.orgasmdown >= 1 ? 'grip:action:noEscape' : 'grip:action:keep'),
        value: () => value + 'Keep',
        color: 'brat',
        difficulty: `<<if $orgasmdown lt 1>>${difficulty}<</if>>`,
        effect: `<<deadwood-reblooms-grip "${hand}" "keep">>`
      },
      {
        id: `${id}-release`,
        actionType,
        cond: () => keep() && V.orgasmdown < 1,
        display: () => text('grip:action:release'),
        value: () => value + 'Release',
        color: 'white',
        effect: `<<deadwood-reblooms-grip "${hand}" "release">>`
      }
    );
    actions.modify(
      { id: `${id}-hide-keep`, actionType, value: `${hand}handholdkeep`, cond: free },
      { id: `${id}-hide-release`, actionType, value: `${hand}handholdstop`, cond: free },
      { id: `${id}-hide-guide`, actionType, value: 'handguide', cond: free }
    );
  }
  maplebirch.tool.macro.before('generateActionsMan', () => grip.restore(), ':storyinit');
  maplebirch.tool.macro.before(
    'endcombat',
    () => {
      grip.clear('left');
      grip.clear('right');
    },
    ':storyinit'
  );

  // 隐藏右臂时跳过资源预解析，其余情况保留游戏原生的体型映射与选图。
  maplebirch.char.use(
    {
      rightarm: {
        srcfn(options: CanvasModelOptionsData) {
          if (options.arm_right === 'none') return '';
          return Renderer.CanvasModels.main.layers.rightarm.srcfn!.call(this, options);
        }
      }
    },
    'main'
  );

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Actions Generation': [
        {
          srcmatch: /(<<set _(left|right)Options to "handheld">>\s*<span[^>]*>)([\s\S]*?)(?=<\/span>)/g,
          to: '$1<<if maplebirch.get("Breakthroughs").promiscuity.grip.target("$2") isnot undefined>><<deadwood-reblooms-grip-status "$2">><<else>>$3<</if>>',
          expected: 2
        }
      ]
    }
  });
}
