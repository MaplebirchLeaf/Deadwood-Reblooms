const NPCS = ['ALEX', 'EDEN', 'GWYLAN', 'KYLAR', 'LEIGHTON', 'ROBIN', 'SYDNEY'] as const;
const branch = /([ \t]*)<<(if|elseif)(\s+\$NPCList\[_npcSlot\]\.vagina\s+isnot\s+["']none["']\s+and\s+\$NPCList\[_npcSlot\]\.penis\s+is\s+["']none["']>>)/;

const patch = {
  srcmatch: branch,
  to: `$1<<$2 $NPCList[_npcSlot].vagina isnot "none" and $NPCList[_npcSlot].vagina isnot "clothed" and $NPCList[_npcSlot].penis isnot "none">>\n\t<<deadwood-reblooms-ejaculation-herm>>\n$1<<elseif$3`,
  expected: 1
};

export default function HermEjaculation(maplebirch: typeof window.maplebirch) {
  maplebirch.tool.inject({
    widgetPassage: Object.fromEntries(NPCS.map(name => [`Widgets Ejaculation-${name}`, [patch]]))
  });
}
