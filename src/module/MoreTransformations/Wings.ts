type Owner = 'raven' | 'vampire';

export default class Wings {
  private static readonly forms = [
    { type: 'demon', style: 'demon', label: ['Demon', '恶魔'] },
    { type: 'angel', style: 'angel', label: ['Angel', '天使'] },
    { type: 'fallenAngel', style: 'fallen', label: ['Fallen angel', '堕天使'] }
  ] as const;

  public static choices(owner: Owner) {
    const [en, cn] = owner === 'raven' ? ['raven', '渡鸦'] : ['vampire', '血族'];
    return Wings.forms.map(({ type, style, label }) => ({
      name: style + owner,
      part: 'wings',
      sources: [owner, type],
      label: () => lanSwitch(`${label[0]} ${en} wings:`, `${label[1]}${cn}羽翼：`)
    }));
  }

  public static pre(options: CanvasModelOptionsData): void {
    options.raven_wings = options.vampire_wings = '';
    if (options.hide_all || options.show_tf === false || isTransformationPartEnabled('bird', 'wings')) return;
    const raven = isTransformationPartEnabled('raven', 'wings');
    if (!raven && !isTransformationPartEnabled('vampire', 'wings')) return;

    // 鸟翼先于诅咒外观。收起鸟翼后，镜中的血翼选择才生效。
    const owner = raven ? 'raven' : 'vampire';
    let fusion = '';
    for (const { type, style } of Wings.forms) {
      const wings = options.transformations?.[type]?.wings;
      const slot = style + '_wings_type';
      const part = V.transformationParts[type].wings;
      if (!isPartEnabled(part) || (wings ? !wings.show : options[slot] !== part)) continue;
      if (!fusion && isChimeraEnabled(style + owner, 'wings')) fusion = part.includes('fallenplus') ? 'fallenplus' : style;
      if (wings) {
        wings.show = false;
      } else {
        (options.divine_wings ??= {})[slot] = part;
        options[slot] = 'hidden';
      }
    }
    if (raven) options.raven_wings = fusion;
    else options.vampire_wings = fusion || 'default';
  }

  public static restore(options: CanvasModelOptionsData): void {
    if (!options.divine_wings) return;
    Object.assign(options, options.divine_wings);
    delete options.divine_wings;
  }
}
