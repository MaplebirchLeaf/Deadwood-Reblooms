type Part = 'wings' | 'tail' | 'eyes';

export default class Appearance {
  // 两种羽毛同时启用时，立绘保留原版鸟类的同一部位。人物只评论画面上的羽毛。
  public static visible(part: Part): boolean {
    return isTransformationPartEnabled('raven', part) && !isTransformationPartEnabled('bird', part);
  }

  private static options(options: CanvasModelOptionsData, part: Part): CanvasModelOptionsData {
    const style = V.transformationParts?.raven?.[part] ?? 'disabled';
    const raven = options.transformations?.raven?.[part];
    const fusion = part === 'wings' && options.raven_wings;
    return {
      ...options,
      [`bird_${part}_type`]: fusion ? `default-${fusion}` : style,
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

  private static layer(original: LayerConfig, part: Part, sidebarWing: boolean): LayerConfig {
    const shadow = (options: CanvasModelOptionsData) => Appearance.options(options, part);
    const layer: LayerConfig = {
      ...original,
      filters: [],
      showfn: options => !options.hide_all && Appearance.visible(part) && !!original.showfn?.(shadow(options)),
      srcfn: options => {
        const source = original.srcfn?.call(original, shadow(options)) ?? original.src;
        if (typeof source !== 'string' || !original.srcfn) return source;
        return source.replace('/transformations/bird/', '/transformations/raven/');
      }
    };
    for (const key of ['zfn', 'masksrcfn', 'animationfn'] as const) {
      const fn = original[key];
      if (fn) layer[key] = options => fn.call(original, shadow(options));
    }
    if (sidebarWing) {
      // 普通翼和散羽沿用渡鸦染色，奇美拉羽色由图层本身提供。
      const tint = (options: CanvasModelOptionsData) => !original.srcfn || !options.raven_wings;
      layer.desaturatefn = tint;
      layer.contrastfn = options => (tint(options) ? 1.55 : 1);
      layer.blendMode = 'multiply';
      layer.blendfn = options => (tint(options) ? '#807990' : '');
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
