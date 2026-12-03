export default function Wren(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-wren-docks-link', passage: 'Docks' });
  core.tool.inject({
    locationPassage: {
      'Estate Cards Intro': [{ src: '<<cards_start_play_options>>', applybefore: '<<deadwood-reblooms-wren-estate-note>>\n', expected: 1 }],
      'Smuggler Pub Wren Approach': [{ src: '<<smuggler_pub_wren>>', applybefore: '<<deadwood-reblooms-wren-pub-recognition>>\n', expected: 1 }]
    },
    widgetPassage: {
      'Wren Widgets': [
        {
          src: '<<if $loft_known and !$loft_wren>>',
          applybefore: '<<deadwood-reblooms-wren-date>><<deadwood-reblooms-wren-after-work>><<deadwood-reblooms-wren-talk-link>><<deadwood-reblooms-wren-gift-link>>',
          expected: 1
        }
      ]
    }
  });
}
