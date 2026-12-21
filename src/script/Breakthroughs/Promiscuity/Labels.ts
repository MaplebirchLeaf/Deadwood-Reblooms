export function text(key: string, values: Record<string, string> = {}) {
  let label = maplebirch.t(`deadwood-reblooms:Breakthroughs:promiscuity:${key}`);
  for (const [name, value] of Object.entries(values)) label = label.replaceAll(`{${name}}`, value);
  return label;
}

export function targetName(index: number) {
  const npc = V.NPCList[index];
  return lanSwitch(npc?.fullDescription, npc?.fullDescription_CN) || npc?.fullDescription || '';
}
