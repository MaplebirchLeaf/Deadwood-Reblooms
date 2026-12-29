// 2.5.8 的 loadNPC 会把同一标识写进常驻记录和在场副本。
export function renameNPC(old: string, key = old.replace(/^deadwood_/, 'deadwood_reblooms_')): string {
  const npc = V.per_npc[old];
  if (npc && !V.per_npc[key]) {
    npc.per = key;
    V.per_npc[key] = npc;
    delete V.per_npc[old];
  }
  for (const active of V.NPCList) if (active?.per === old) active.per = key;
  return key;
}

// 原版按 lastTaken 找回衣物，寄存中的衣物也要跟着衣柜一起改名。
export function renameWardrobe(old: string, key = old.replace(/^deadwood_/, 'deadwood_reblooms_')): void {
  if (!V.wardrobes[old] || V.wardrobes[key]) return;
  V.wardrobes[key] = V.wardrobes[old];
  delete V.wardrobes[old];
  if (V.wardrobe_location === old) V.wardrobe_location = key;
  if (V.wardrobes.shopReturn === old) V.wardrobes.shopReturn = key;
  for (const slot of Object.keys(V.worn)) {
    for (const item of [V.worn[slot], V.carried[slot], ...V.store[slot]]) if (item.lastTaken === old) item.lastTaken = key;
  }
}
