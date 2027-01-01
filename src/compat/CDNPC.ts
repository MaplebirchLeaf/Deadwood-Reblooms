import type { Clothes } from '@/module/NPCSidebarPortrait/Wardrobe';

export default class CDNPC {
  public static register(core: typeof maplebirch): void {
    core.tool.onInit(() => {
      const macro = 'modelprepare-nnpc-clothes';
      if (!core.SugarCube.Macro.has(macro)) return;
      core.tool.wrap(macro, function (next) {
        // 设置页另传重置参数。只接管场景中自动识别的服装，保留 CDNPC 已存的搭配。
        const [name, set] = this.args;
        if (this.args.length !== 2 || name !== T.customNNPCDetectedName || set !== T.customNNPCDetectedClothesSet || set === 'naked') return next();
        const sets = V.customNNPC?.customClothesSets?.[name];
        if (!sets || set in sets) return next();

        const slot = V.NPCList[0]?.fullDescription === name ? 0 : undefined;
        const clothes = core.npc.Clothes.wardrobe.resolve(name, slot);
        if (!clothes) return next();

        // CDNPC 在宏内复制套装。渲染后移除临时搭配，避免把当天的校服或剧情换装存成常服。
        sets[set] = CDNPC.outfit(name, clothes);
        try {
          return next();
        } finally {
          delete sets[set];
        }
      });
    });
  }

  private static outfit(name: string, clothes: Clothes) {
    const [upper_tucked, lower_tucked] = V.maplebirch.npc[name.toLowerCase()].tucked;
    const slots = setup.clothes_all_slots.map((slot: keyof Clothes) => {
      const part = clothes[slot];
      const index = part ? clothesIndex(slot, part) : 0;
      return [slot, { ...setup.clothes[slot][index], ...part, index }];
    });
    return { ...Object.fromEntries(slots), upper_tucked, lower_tucked, altsleeve: clothes.upper?.altsleeve === 'alt' };
  }
}
