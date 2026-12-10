function reaction(anchor: string | RegExp, widget: string, position: 'applybefore' | 'applyafter' = 'applybefore') {
  return {
    ...(typeof anchor === 'string' ? { src: anchor } : { srcmatch: anchor }),
    [position]: `\n<<deadwood-reblooms-${widget}>>\n`,
    expected: 1
  };
}

export default function Reactions(maplebirch: typeof window.maplebirch): void {
  const { tool } = maplebirch;
  for (const [name, widget, passage] of [
    ['sea1', 'whale-reaction "sea_encounter"'],
    ['run_text', 'horse-reaction "pursuit"'],
    ['robinhug', 'undead-reaction "Robin"', 'Robin Hug']
  ]) {
    tool.wrap(
      name,
      function (next) {
        if (!passage || V.passage === passage) new maplebirch.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-${widget}>>`);
        return next();
      },
      'storyinit'
    );
  }
  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-horse-reaction "stable"', passage: 'Farm Horses In Alex' },
    { widget: 'deadwood-reblooms-whale-reaction "mason"', passage: 'Lake Mason Greet' },
    { widget: 'deadwood-reblooms-undead-reaction "Whitney"', passage: 'Whitney Home Intro 3 Bedroom Sit' }
  );
  tool.inject({
    locationPassage: {
      'Bird Tower Perch': [reaction('<<if $syndromebird isnot 1>>', 'great-hawk-reaction')],
      'Riding School Lesson': [reaction('<<if monsterCanAppearForType("horse")>>', 'horse-reaction "lesson"')],
      'Farm Horses Brush': [reaction('<<farm_brush>>', 'horse-reaction "brush"')],
      'Sea Beach': [reaction('<<effects>>', 'whale-reaction "beach"', 'applyafter')],
      'Mer Street': [reaction('<<streeteffects>>', 'whale-reaction "mer"')],
      'Lake Depths': [reaction('<<lakeeffects>>', 'whale-reaction "lake"', 'applyafter')],
      'Rocks Dive': [reaction('<<elseif $phase is 1>>', 'whale-reaction "dive"')],
      'Pirate Deck': [reaction('<<if $stress gte $stressmax and !$possessed>>', 'whale-reaction "pirate"')],
      'Pirate Bilge': [reaction('<<if $stress gte $stressmax and !$possessed>>', 'whale-reaction "bilge"')],
      Sea: [reaction('<<effects>>', 'whale-reaction "sea_encounter"', 'applyafter')],
      'Sea Rocks': [reaction('<<waterbr 2>>', 'whale-reaction "sea_encounter"', 'applyafter')],
      'Sea Tentacles': [reaction(/\$tentacles\[0\]\.shaft to (['"])waist\1>>/, 'whale-reaction "tentacle"', 'applyafter')],
      'Lake Underwater Tentacles': [reaction('<<tentaclestart 6 8>>', 'whale-reaction "tentacle"', 'applyafter')],
      'Temple Jordan': [reaction('<<if $spear_vessel is "held">>', 'undead-reaction "Jordan"')],
      'Temple Sydney': [reaction('<<sydneyOptions>>', 'undead-reaction "Sydney"')],
      'Hospital Bed Examination': [reaction('<<if $passoutReason>>', 'undead-reaction "Harper"')],
      'Gwylan Talk Shop': [reaction('<<gwylanOptions>>', 'undead-reaction "Gwylan"')],
      'Kylar Orphanage Cuddle': [reaction(/<<if [^<>\r\n]*\$kylar\.timer\.love lte 0>>/, 'undead-reaction "Kylar"')],
      'Farm Rest': [reaction('<<if isLoveInterest("Alex")>>', 'undead-reaction "Alex"', 'applyafter')],
      'Eden Cuddle': [reaction('<<if Time.hour isnot 0>>', 'undead-reaction "Eden"')],
      'Avery Date 2': [reaction(/['"]Avery['"]\s+['"]romantic['"]>>\s*<br>\s*<br>/, 'undead-reaction "Avery"', 'applyafter')],
      'Wolf Cave Bed': [reaction(/trauma -10>>(?=\s*<<elseif \$wolfpackharmony gte 10>>)/, 'undead-reaction "Black Wolf"', 'applyafter')]
    },
    widgetPassage: {
      'Widgets Effects Man': [reaction(/<<set \$stalk_end to "escaped">>(?=\s*<<else>>\s*<<stalk_run_events>>)/, 'horse-reaction "escape"')]
    }
  });
}
