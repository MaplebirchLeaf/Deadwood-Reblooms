export default function Wren(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-wren-docks-link', passage: 'Docks' });
  core.tool.inject({
    locationPassage: {
      'Estate Cards Intro': [{ src: '<<cards_start_play_options>>', applybefore: '<<deadwood-reblooms-wren-estate-note>>\n', expected: 1 }],
      'Smuggler Pub Wren Approach': [{ src: '<<smuggler_pub_wren>>', applybefore: '<<deadwood-reblooms-wren-pub-recognition>>\n', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Named Npcs': [
        {
          srcmatch: /(<<case Wren>>)([^<]*(?:<<NPC_CN_NAME _npc>>\s*)?<<if \$NPCName\[_i\]\.love gte 35>>[\s\S]*?)(?=<<case (?:Zephyr|Niki)>>)/,
          to: "$1<<if $Romance?.dates?.wren>><<= maplebirch.auto('Wren')>><<Wrenrelationshiptext>><<else>>$2<</if>>\n\t\t",
          expected: 1
        }
      ],
      'Wren Widgets': [{ src: '<<if $loft_known and !$loft_wren>>', applybefore: '<<deadwood-reblooms-wren-date>><<deadwood-reblooms-wren-after-work>>', expected: 1 }]
    }
  });
}
