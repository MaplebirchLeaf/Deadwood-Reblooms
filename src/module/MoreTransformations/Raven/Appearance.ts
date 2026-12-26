type Part = 'wings' | 'plumage' | 'tail' | 'eyes';

export default class Appearance {
  private static readonly colours: Record<string, string> = {
    default: '#807990',
    angel: '#939fbc',
    demon: '#98566d',
    fallen: '#937b88',
    fallenplus: '#8785b0'
  };

  public static readonly wings = [
    { type: 'demon', id: 'demonraven', slot: 'demon_wings_type', label: ['Demon raven wings:', '恶魔渡鸦羽翼：'] },
    { type: 'angel', id: 'angelraven', slot: 'angel_wings_type', label: ['Angel raven wings:', '天使渡鸦羽翼：'] },
    { type: 'fallenAngel', id: 'fallenraven', slot: 'fallen_wings_type', label: ['Fallen angel raven wings:', '堕天使渡鸦羽翼：'] }
  ] as const;

  // 两种羽毛同时启用时，立绘保留原版鸟类的同一部位。人物只评论画面上的羽毛。
  public static visible(part: Part): boolean {
    return isTransformationPartEnabled('raven', part) && !isTransformationPartEnabled('bird', part);
  }

  /** 每帧判断融合，只改绘制选项，保留镜子里实际选择的部件。 */
  public static pre(options: CanvasModelOptionsData): void {
    options.raven_wings = '';
    if (options.hide_all || options.show_tf === false || !Appearance.visible('wings')) return;

    // 战斗只画一对主翼。侧栏沿用原版鸟类融合的天使或堕天使副翼。
    for (const { type, id, slot } of Appearance.wings) {
      const wings = options.transformations?.[type]?.wings;
      const style = V.transformationParts[type].wings;
      if (!isPartEnabled(style) || (wings ? !wings.show : options[slot] !== style)) continue;
      const fused = !options.raven_wings && isChimeraEnabled(id, 'wings');
      const variant = type === 'fallenAngel' ? (style.includes('fallenplus') ? 'fallenplus' : 'fallen') : type;
      if (fused) options.raven_wings = variant;
      if (wings) {
        wings.show = false;
      } else {
        (options.raven_original ??= {})[slot] = style;
        options[slot] = fused && type !== 'demon' ? (variant === 'fallenplus' ? 'harpy-fallenplus' : 'harpy-default') : 'hidden';
      }
    }
  }

  /** 同一侧栏会用原参数重绘，不能把副翼或隐藏标记当成下一帧的款式。 */
  public static restore(options: CanvasModelOptionsData): void {
    if (!options.raven_original) return;
    Object.assign(options, options.raven_original);
    delete options.raven_original;
  }

  /** 赦免形态沿用天使主翼，侧栏副翼和战斗贴图各自保留赦免款。 */
  private static options(options: CanvasModelOptionsData, part: Part): CanvasModelOptionsData {
    const style = V.transformationParts?.raven?.[part] ?? 'disabled';
    const raven = options.transformations?.raven?.[part];
    const fusion = part === 'wings' && isTransformationPartEnabled('raven', part) ? options.raven_wings : '';
    return {
      ...options,
      [`bird_${part}_type`]: fusion ? `default-${fusion === 'fallenplus' ? 'angel' : fusion}` : style,
      bird_wing_left: options.bird_wing_left ?? 'idle',
      bird_wing_right: fusion === 'demon' && options.demon_wings_state === 'cover' ? 'cover' : (options.bird_wing_right ?? 'idle'),
      bird_wings_layer: V.wingslayer,
      bird_tail_layer: V.taillayer ?? 'back',
      // 原版尾羽也读取其他动物的恶魔混合尾，鸦尾保持独立。
      demon_tail_state: part === 'tail' ? 'idle' : options.demon_tail_state,
      transformations: {
        ...options.transformations,
        bird: {
          ...options.transformations?.bird,
          [part]: {
            ...options.transformations?.bird?.[part],
            ...raven,
            type: 'bird',
            state: part === 'tail' ? 'default' : (raven?.state ?? 'default'),
            style: fusion || 'default',
            inFront: raven?.inFront ?? fusion === 'demon',
            show: isTransformationPartEnabled('raven', part) && raven?.show !== false
          }
        }
      }
    };
  }

  private static layer(original: LayerConfig, part: Part, nativeWing: boolean): LayerConfig {
    const shadow = (options: CanvasModelOptionsData) => Appearance.options(options, part);
    const layer: LayerConfig = {
      ...original,
      filters: [],
      showfn: options => !options.hide_all && Appearance.visible(part) && !!original.showfn?.(shadow(options)),
      srcfn: options => {
        const source = original.srcfn?.call(original, shadow(options)) ?? original.src;
        return !nativeWing && typeof source === 'string' ? source.replace('/transformations/bird/', '/transformations/raven/') : source;
      }
    };
    for (const key of ['zfn', 'masksrcfn', 'animationfn'] as const) {
      const fn = original[key];
      if (fn) layer[key] = options => fn.call(original, shadow(options));
    }
    if (nativeWing) {
      // 侧栏跟随当前美化的鸟翼与收翼遮罩。新增层排在原版层之后，主翼要先于同层的副翼绘制。
      const z = layer.zfn;
      if (z) layer.zfn = options => z(options) - 0.1;
      layer.desaturate = true;
      layer.contrast = 1.55;
      layer.blendMode = 'multiply';
      layer.blendfn = options => Appearance.colours[options.raven_wings || 'default'];
    }
    return layer;
  }

  public static layers(model: 'main' | 'combatMainPc', parts: Record<string, Part>): CanvasLayerMap {
    const layers: CanvasLayerMap = {};
    const original = (Renderer.CanvasModels as Record<string, CanvasModelOptions>)[model].layers;
    for (const [name, part] of Object.entries(parts)) layers[`raven_${name}`] = Appearance.layer(original[name], part, model === 'main' && part === 'wings');
    // 战斗中翅膀覆在肩背上，收进头发和帽檐后方。侧栏仍按原版站姿收拢。
    const front = layers.raven_birdWingsFront;
    if (front) {
      const z = front.zfn!;
      front.zfn = options => Math.min(z(options), 80);
    }
    return layers;
  }
}
