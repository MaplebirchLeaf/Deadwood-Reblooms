import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Cheats(core: MaplebirchCore): void {
  const breakthroughs = core.get('Breakthroughs')!;
  const { macro } = core.tool;
  macro.before('numberStepper', function () {
    const id = this.args[2];
    if (breakthroughs.attributes.includes(id)) this.args[3] = { ...this.args[3], max: breakthroughs.limit(id) };
  });

  core.once(':storyinit', () => {
    const original = window.settingValueNameFromValue;
    window.settingValueNameFromValue = (name, value) => (name === 'penissizemax' && value === 7 ? lanSwitch('Gargantuan', '骇人') : original(name, value));
  });

  // 作弊菜单和尺寸设置共用原版档位名称，保留滑块各自的回调与最小值限制。
  const label = (value: number) => window.settingValueNameFromValue('penissizemax', value);
  macro.before('numberslider', function () {
    if (this.args[0] !== '$player.penissize') return;
    this.args[3] = 7;
    this.args[5].value = label;
  });

  const coloured = (value: number) => `<span style="color: ${ColourUtils.interpolateMultiple(['--teal', '--pink'], value / 7)}">${label(value)}</span>`;
  macro.before('rangeslider', function () {
    if (this.args[1] !== '$penissizemax') return;
    this.args[5] = 7;
    this.args[8].value = (min: number, max: number) => `${coloured(min)} - ${coloured(max)}`;
  });
}
