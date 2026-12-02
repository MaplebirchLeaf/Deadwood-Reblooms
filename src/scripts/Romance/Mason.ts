export default function Mason(core: typeof maplebirch): void {
  core.tool.addTo(
    'BeforeLinkZone',
    { passage: 'Mason Walk', widget: 'deadwood-reblooms-mason-stream-link' },
    { passage: 'Garden', widget: 'deadwood-reblooms-mason-garden-link' },
    { passage: 'School Pool', widget: 'deadwood-reblooms-mason-pool-link' },
    { passage: 'Lake Waterfall', widget: 'deadwood-reblooms-mason-lake-link' }
  );
  core.tool.inject({
    widgetPassage: {
      'Widgets Named Npcs': [
        {
          srcmatch: /(<<case Mason>>)([^<]*(?:<<NPC_CN_NAME _npc>>\s*)?<<if \$NPCName\[_i\]\.love gte 35>>[\s\S]*?)(?=<<case Morgan>>)/,
          to: "$1<<if $Romance?.dates?.mason>><<= maplebirch.auto('Mason')>><<Masonrelationshiptext>><<else>>$2<</if>>\n\t\t",
          expected: 1
        }
      ],
      'Widgets Mason': [
        {
          srcmatch: /<<socialiseicon>>(?=<<link \[\[[^|\]\r\n]+\|Mason Pond Chat\]\]>>)/,
          applybefore: '<<deadwood-reblooms-mason-date>>',
          expected: 1
        }
      ]
    }
  });
}
