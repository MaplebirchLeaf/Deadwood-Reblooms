import Bottles from './Vampire/Bottles';
import Combat from './Vampire/Combat';
import Communion from './Vampire/Communion';
import Donors from './Vampire/Donors';
import Hunter from './Vampire/Hunter';
import Status from './Vampire/Status';
import Wardrobe from './Vampire/Wardrobe';

export default function Vampire(core: typeof maplebirch): void {
  const { tool } = core;
  Status(core);
  Bottles(core);
  Communion(core);
  Combat(core);
  Donors(core);
  Hunter(core);
  Wardrobe(core);
  tool.addTo('BeforeLinkZone', { passage: 'Castle', widget: 'deadwood-reblooms-vampire-cellar-link' });
  const { moor } = core.get('MoreTransformations')!.vampire;

  // 原版只有正常赶路才显示移动速度。巨鹰追猎、昏迷和其他随机遭遇保留原来的优先级。
  tool.macro.before('travelSpeedOptions', function () {
    if (V.passage !== 'Moor' || V.moor !== 30 || V.moor_hunt || V.combat || V.nextPassage || V.nextPassageCheck) return;
    new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-path>>');
  });
  // 中段的闲暇事件。原版先判定搜寻、遗物和危险，原有的「继续」可以直接走开。
  tool.macro.after('eventAmbient', function () {
    if (V.passage !== 'Moor' || V.moor_hunt || V.possessed || V.replayScene || V.statFreeze || V.frozenValues) return;
    if (moor.clear && !moor.pursued) return;
    if (this.contextHas(ctx => ctx.name === 'eventsmoormid')) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-tracks>>');
  });

  // 只扩展原版滑翔的判定，不解锁鸟翼飞行、巢穴或飞行捷径。
  const wings = ' or $maplebirch.transformation.vampire.level gte 4';
  const glide = { src: '$harpy gte 6 or $angel gte 6 or $demon gte 6 or $fallenangel gte 2', applyafter: wings, expected: 1 };
  const chase = '$angel gte 6 or $fallenangel gte 2 or $demon gte 6 or $harpy gte 6';
  tool.inject({
    locationPassage: {
      'Bog Intro': [glide],
      'Meadow Tunnel': [glide],
      'Commercial rooftops': [{ srcmatchgroup: /\$harpy gte 6 or \$angel gte 6 or \$demon gte 6 or \$fallenangel gte 2/g, to: '$&' + wings, expected: 2 }]
    },
    widgetPassage: {
      'Moor Widgets': [glide],
      'Widgets Stalk': [{ src: chase, applyafter: wings, expected: 1 }],
      'Widgets Text': [{ src: '$angel gte 6 or $demon gte 6 or $fallenangel gte 2 or $harpy gte 6', applyafter: wings, expected: 1 }],
      Traits: [{ src: chase, applyafter: wings, expected: 1 }]
    }
  });
}
