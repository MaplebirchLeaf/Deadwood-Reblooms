export default function Vows(core: typeof maplebirch): void {
  core.tool.inject({
    widgetPassage: {
      'Widgets Text': [
        {
          srcmatchgroup: /\$templePromised isnot _args\[0\]/g,
          applyafter: ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and _args[0] is "Robin")',
          expected: 2
        }
      ],
      'Widgets Combat': [
        // 扩展誓约伴侣比较，保留原版及其他模组追加的条件。
        {
          srcmatchgroup: /\$templePromised isnot \$_taker/g,
          applyafter:
            ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $_taker is "Robin")' +
            ' and !(maplebirch.get("Romance")?.robin.temple?.secret.protectsRiteVows and ["Robin", "Sydney"].includes($_taker))' +
            ' and !(($Romance?.robin?.temple?.dual_promise or maplebirch.get("Romance")?.robin.temple?.secret.protectsRiteVows) and Array.isArray(_args[0]) and _args[0].length is 2' +
            ' and ["Robin", "Sydney"].includes($_npc?.fullDescription) and ["Robin", "Sydney"].includes($_npc2?.fullDescription)' +
            ' and $_npc.fullDescription isnot $_npc2.fullDescription)',
          expected: 2
        },
        {
          src: '$templePromised isnot _args[0]',
          applyafter:
            ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and _args[0] is "Robin") and !(maplebirch.get("Romance")?.robin.temple?.secret.protectsRiteVows and ["Robin", "Sydney"].includes(_args[0]))',
          expected: 1
        },
        {
          src: '$templePromised isnot $_npc.fullDescription',
          applyafter:
            ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $_npc.fullDescription is "Robin") and !(maplebirch.get("Romance")?.robin.temple?.secret.protectsRiteVows and ["Robin", "Sydney"].includes($_npc.fullDescription))',
          expected: 1
        }
      ],
      Widgets: [
        // 原版变身判定也要识别独立誓约，避免和罗宾相处时误判为违誓。
        {
          src: '$templePromised isnot $NPCList[$vaginatarget].fullDescription',
          applyafter: ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $NPCList[$vaginatarget].fullDescription is "Robin")',
          expected: 1
        },
        {
          src: '$templePromised isnot $NPCList[$penistarget].fullDescription',
          applyafter: ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $NPCList[$penistarget].fullDescription is "Robin")',
          expected: 1
        },
        // 只扩展原版伴侣条件，继续使用原版的结果提示。
        {
          src: '$templePromised is _args[0]',
          applyafter: ' or ($Romance?.robin?.temple?.temple_promised is "Robin" and _args[0] is "Robin")',
          expected: 1
        }
      ]
    }
  });
}
