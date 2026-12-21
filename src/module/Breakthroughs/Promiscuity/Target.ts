// 换回合或更换目标后，原版可能仍保留上一名 NPC 的索引。
export function activeNPC(index: number) {
  const npc = V.NPCList[index];
  return npc?.active === 'active' && npc.stance !== 'defeated' ? npc : undefined;
}

export function hasPenis(index: number): boolean {
  const npc = activeNPC(index);
  return !!npc && npc.penis !== 'clothed' && !npc.chastity.penis.includes('chastity') && ((npc.penis !== 'none' && npc.penissize > 0) || npcHasStrapon(index));
}

export function penisAvailable(index: number): boolean {
  return V.NPCList[index]?.penis === 0 && hasPenis(index);
}
