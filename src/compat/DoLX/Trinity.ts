type Choices = Record<string, 0 | [string, string]>;

export default class Trinity {
  public static register(core: typeof maplebirch): void {
    const { widgetPassage } = core.tool.zone;
    const mirror = 'Widgets Mirror';
    widgetPassage[mirror] = widgetPassage[mirror].filter(rule => ![rule.to, rule.applybefore].some(value => value?.includes('_divine')));

    // 从本次已解锁的选项分组，保留 DoLX 的款式、组合形态和本地化名称。
    core.tool.defineS('deadwood-reblooms-divine-parts', (choices: Choices, part: 'wings' | 'halo') => {
      const output = document.createDocumentFragment();
      const forms = new Set(Object.values(choices).flatMap(value => (value ? [value[0]] : [])));
      for (const form of forms) {
        const options: Record<string, string> = {};
        for (const [label, value] of Object.entries(choices)) {
          if (!value) options[label] = 'disabled';
          else if (value[0] === form) options[label] = value[1];
        }
        const selected = V.transformationParts[form][part];
        // autoselect 遇到隐藏或自定义款式时会改选第一项，打开镜子应保留原值。
        if (!Object.values(options).includes(selected)) options[lanSwitch('Current', '当前')] = selected;
        const field = '$transformationParts.' + form + '.' + part;
        output.append(core.SugarCube.Wikifier.wikifyEval('<<listbox "' + field + '" autoselect>><<optionsfrom ' + JSON.stringify(options) + '>><</listbox>>'));
      }
      return output;
    });
    core.tool.inject({
      widgetPassage: {
        [mirror]: [
          ...(['halo', 'divineWings'] as const).map(choice => ({
            srcmatch: new RegExp('<<listbox "_' + choice + 'Choice" autoselect>>\\s*<<optionsfrom _options>>\\s*<</listbox>>'),
            to: '<<if maplebirch.get("Breakthroughs").trinity.active>><<deadwood-reblooms-divine-parts _options "' + (choice === 'halo' ? 'halo' : 'wings') + '">><<else>>$&<</if>>',
            expected: 1
          })),
          {
            // 独立选择框已直接写入对应部件。跳过清除其他形态的回调，保留共用的立绘刷新。
            srcmatchgroup: /(['"])div\.tf-(?:halo|divine-wings) select\.macro-listbox\1\s*,\s*function\s*\([^)]*\)\s*\{/g,
            applyafter: 'if (maplebirch.get("Breakthroughs").trinity.active) return;',
            expected: 2
          }
        ]
      }
    });
  }
}
