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
      ]
    }
  });
}
