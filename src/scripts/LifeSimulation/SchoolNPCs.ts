// ./src/scripts/LifeSimulation/SchoolNPCs.ts

import { SCHOOL_CAMPUS_LOCATIONS, SCHOOL_STUDENT_ROSTER, type SchoolDressPolicy, type SchoolStudent } from '../../modules/LifeSimulation/School';
import type { WardrobeItem } from '../../modules/NPCSidebarPortrait';
import { sync } from '../NamedNPCSidebarPortrait/NPCOutfitSets/Clothes';

export default function SchoolNPCs(maplebirch: typeof window.maplebirch): void {
  if (!maplebirch.get('NPCSidebarPortrait')) return;

  maplebirch.tool.onInit(() => {
    const wardrobe = maplebirch.npc.Clothes.wardrobe;

    const applyFreeDress = (student: SchoolStudent, clothes: WardrobeItem): void => {
      if (student === 'Sydney') return;
      wardrobe.strip(clothes, ['upper', 'lower']);
      if (student === 'Robin') wardrobe.put(clothes, C.npc.Robin.pronoun === 'm' ? 'tshirt_shorts' : 'summer_sundress');
      if (student === 'Kylar') wardrobe.put(clothes, 'hoodie_legwarmers');
      if (student === 'Whitney') wardrobe.put(clothes, Time.season === 'winter' ? 'hoodie_legwarmers' : 'tshirt_shorts');
    };

    const applyRevealingDress = (student: SchoolStudent, clothes: WardrobeItem): void => {
      applyFreeDress(student, clothes);
      if (!maplebirch.get('LifeSimulation')!.school.prefersRevealingOutfit(student)) return;
      if (student === 'Robin' || student === 'Whitney') wardrobe.strip(clothes, 'upper');
      if (student === 'Sydney' || student === 'Kylar') wardrobe.strip(clothes, 'lower');
    };

    for (const student of SCHOOL_STUDENT_ROSTER) {
      wardrobe.modify(student, (clothes, context) => {
        if (context.key === 'naked') return;
        if (!SCHOOL_CAMPUS_LOCATIONS[student].includes(context.location)) return;
        const policy = V.LifeSimulation?.school?.dress?.active as SchoolDressPolicy | undefined;
        if (!policy || policy === 'uniform') return;

        if (maplebirch.get('LifeSimulation')!.school.requiresNudity) {
          wardrobe.put(clothes, 'naked');
          return;
        }

        if (policy === 'free') applyFreeDress(student, clothes);
        else applyRevealingDress(student, clothes);
      });
      // 服饰政策先改完立绘，最后只同步一次给原版具名 NPC 与本次 npcInject。
      wardrobe.modify(student, (clothes, context) => sync(student, context.key === 'naked' ? 'naked' : `${student.toLowerCase()}_${context.key}`, clothes));
    }
  });
}
