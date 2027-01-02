type PortraitStep = {
  name: string;
  render(image: HTMLCanvasElement, layer: { image: HTMLCanvasElement; npcRoot?: string }, context: unknown): HTMLCanvasElement;
};

/** BSA 先匹配的图片优先。只移动已启用的兼容包，保留其他图包的相对顺序。 */
export default class ImagePacks {
  public static readonly base = 'Deadwood-Reblooms-Images';
  public static readonly packs = [
    { suffix: 'mysterious', name: 'Mysterious', dir: 'Mysterious', type: 'Deadwood-Reblooms-Mysterious' },
    { suffix: 'fem-goose', name: 'Fem Goose', dir: 'Fem Goose Compilation', type: 'Deadwood-Reblooms-Fem-Goose-Compilation' }
  ];

  public static register(core: typeof maplebirch): void {
    core.once(':storyready', () => ImagePacks.portraits());
    const selector = window.addonBeautySelectorAddon;
    if (!selector) return;
    const registered = selector.getTypeOrder();
    if (!ImagePacks.packs.some(patch => registered.some(pack => pack.type === patch.type))) return;

    // 选择器在模组加载结束时另行读入玩家保存的顺序。
    ImagePacks.prioritize(registered);
    core.once(':sugarcube', () => {
      if (selector.typeOrderUsed) ImagePacks.prioritize(selector.typeOrderUsed);
    });

    // BSA 菜单先替换启用列表，再保存。交回框架刷新图片缓存。
    const save = selector.saveOrder.bind(selector);
    selector.saveOrder = types => {
      const active = selector.typeOrderUsed;
      if (!active || !ImagePacks.prioritize(active)) return save(types);
      selector.typeOrderUsed = active;
      return save(active.map(pack => pack.type));
    };
  }

  private static portraits(): void {
    const step: PortraitStep | undefined = Renderer.RenderingPipeline.find((entry: PortraitStep) => entry.name === 'npc-portrait');
    if (!step) return;
    // 框架已套用侧栏遮罩。跨域图层不能再读像素细裁特写，保留原遮罩和镜像。
    const render = step.render.bind(step);
    const blocked = new WeakSet<HTMLCanvasElement>();
    step.render = (image, layer, context) => {
      if (!blocked.has(layer.image)) {
        try {
          return render(image, layer, context);
        } catch (error) {
          if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
          image.getContext('2d')!.restore();
          blocked.add(layer.image);
        }
      }
      return render(image, { ...layer, npcRoot: undefined }, context);
    };
  }

  private static prioritize(packs: { type: string }[]): boolean {
    let moved = false;
    // 从低优先级开始，依次排在本体、对应原图包和较低优先级的兼容包前。
    const before = [ImagePacks.base];
    for (let i = ImagePacks.packs.length - 1; i >= 0; i--) {
      const patch = ImagePacks.packs[i];
      const from = packs.findIndex(pack => pack.type === patch.type);
      if (from < 0) continue;
      const to = packs.findIndex(pack => before.includes(pack.type) || pack.type === `${patch.name} ImagePack`);
      if (to >= 0 && from > to) {
        packs.splice(to, 0, ...packs.splice(from, 1));
        moved = true;
      }
      before.push(patch.type);
    }
    return moved;
  }
}
