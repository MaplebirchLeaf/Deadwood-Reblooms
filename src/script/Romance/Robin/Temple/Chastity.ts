export default function Chastity(core: typeof maplebirch): void {
  core.tool.inject({
    widgetPassage: {
      'Widgets speech-Robin': [
        {
          src: '<<speechPool "Robin">>',
          applyafter: '\n\t\t<<deadwood-reblooms-robin-chastity-speech>>',
          expected: 1
        }
      ],
      'Widgets Ejaculation-ROBIN': [
        ['$NPCList[_npcSlot].vagina is "vagina"', 'vagina', 'deadwood-reblooms-robin-chastity-ejac-trib'],
        ['$NPCList[_npcSlot].vagina is "otheranusfrot" or $NPCList[_npcSlot].vagina is "otheranusentrance"', 'anus', 'deadwood-reblooms-robin-chastity-ejac-otheranus'],
        ['$NPCList[_npcSlot].vagina is "frot"', 'vagina', 'deadwood-reblooms-robin-chastity-ejac-frot'],
        ['$NPCList[_npcSlot].penis is "vaginaentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "vagina"'],
        ['$NPCList[_npcSlot].penis is "vaginaimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "vagina"'],
        ['$NPCList[_npcSlot].penis is "cheeks"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "cheeks"'],
        ['$NPCList[_npcSlot].penis is "anusentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'],
        ['$NPCList[_npcSlot].penis is "anusimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'],
        [
          '$NPCList[_npcSlot].penis is "otheranusfrot" or $NPCList[_npcSlot].penis is "otheranusentrance" or $NPCList[_npcSlot].penis is "otheranusimminent"',
          'penis',
          'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'
        ],
        ['$NPCList[_npcSlot].penis is "penis"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "penis"'],
        ['$NPCList[_npcSlot].penis is "penisentrance" or $NPCList[_npcSlot].penis is "penisimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-penis'],
        ['$NPCList[_npcSlot].penis is "mouthentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-mouth'],
        ['$NPCList[_npcSlot].penis is "mouthimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-mouth']
      ].map(([condition, part, widget]) => ({
        src: `<<elseif ${condition}>>`,
        applybefore: `<<elseif (${condition}) and $NPCList[_npcSlot].chastity.${part}.includes("${part === 'anus' ? 'shield' : 'chastity'}")>><<${widget}>>\n`,
        expected: 1
      }))
    }
  });
}
