import type { TrinityEncounter } from '@/module/Breakthroughs/Trinity';

export default function (maplebirch: typeof window.maplebirch) {
  const { trinity } = maplebirch.get('Breakthroughs')!;

  const action = (encounter: TrinityEncounter) => ({
    id: `trinity-expunge-${encounter.toLowerCase()}`,
    actionType: 'mouthaction' as const,
    combatType: encounter,
    cond: () => trinity.canExpunge(encounter),
    display: () => maplebirch.t('deadwood-reblooms:Breakthroughs:trinity:action:expunge'),
    value: () => `BreakthroughsTrinityExpunge${encounter}`,
    color: 'def',
    order: 1,
    effect: `<<deadwood-reblooms-trinity-expunge "${encounter}">>`
  });

  // 堕天使的清除来自原版仪式剧情中的同名能力，只接入框架已有结算点，不改写遭遇战 passage。
  maplebirch.combat.actions.reg(action('Default'), action('Struggle'), action('Tentacle'));

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Combat Tentacle Adv': [
        // 沿用原版放逐的命中、双手与满纯洁倍率，只把每层固定伤害扩展为固定值加初始生命百分比。
        {
          src: '<<if $rng lte ($purity / 20)>>',
          applybefore: '<<set _deadwood_reblooms_banish_damage to 10 + Math.floor(_tentacle.tentaclehealthstart * 0.1)>>',
          expected: 1
        },
        {
          srcmatch: /<<set _tentacle\.tentaclehealth -= 10 \* _multi>><<tentacle_record "banish" `?10 \* _multi`?>>/g,
          to: '<<set _tentacle.tentaclehealth -= _deadwood_reblooms_banish_damage * _multi>><<tentacle_record "banish" `_deadwood_reblooms_banish_damage * _multi`>>',
          expected: 2
        }
      ]
    }
  });
}
