import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function (maplebirch: MaplebirchCore): void {
  maplebirch.tool.onInit(() => {
    maplebirch.on(':npcInject', data, 'Zephyr data');

    function data(npcName: string): void {
      if (npcName !== 'Zephyr') return;
      const npc = V.NPCName?.find((data: any) => data?.nam === npcName);
      if (!npc) return;
      npc.hair_side_type = 'braid left';
      npc.hair_fringe_type = 'sweep';
      npc.hair_sides_length = 600;
      npc.hair_fringe_length = 200;
    }

    const wardrobe = maplebirch.npc.Clothes.wardrobe;
    wardrobe.base('Zephyr', clothes => {
      wardrobe.put(clothes, C.npc?.Zephyr?.pronoun === 'm' ? 'male_underwear' : 'female_underwear');
    });
    wardrobe.wear('Zephyr', '*', 'pirate_captain');
  });
}
