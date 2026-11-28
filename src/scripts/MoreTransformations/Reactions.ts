function reaction(anchor: string | RegExp, widget: string, position: 'applybefore' | 'applyafter' = 'applybefore') {
  return {
    ...(typeof anchor === 'string' ? { src: anchor } : { srcmatch: anchor }),
    [position]: `\n<<deadwood-reblooms-${widget}>>\n`,
    expected: 1
  };
}

export default function Reactions(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    locationPassage: {
      'Bird Tower Perch': [reaction('<<if $syndromebird isnot 1>>', 'great-hawk-reaction')],
      'Riding School Lesson': [reaction('<<if monsterCanAppearForType("horse")>>', 'horse-reaction "lesson"')],
      'Farm Horses Brush': [reaction('<<farm_brush>>', 'horse-reaction "brush"')],
      'Farm Horses In Alex': [reaction(/<<link \[\[[^\]\r\n]+\|Farm Work\]\]>>/, 'horse-reaction "stable"')],
      'Sea Beach': [reaction('<<water>><<waterbr 2>><<effects>>', 'whale-reaction "beach"', 'applyafter')],
      'Mer Street': [reaction('<<streeteffects>>', 'whale-reaction "mer"')],
      'Lake Depths': [reaction('<<lakeeffects>>', 'whale-reaction "lake"', 'applyafter')],
      'Rocks Dive': [reaction('<<elseif $phase is 1>>', 'whale-reaction "dive"')],
      'Lake Mason Greet': [reaction(/<<link \[\[[^\]\r\n]+\|Lake Depths\]\]>>/, 'whale-reaction "mason"')],
      'Temple Jordan': [reaction('<<if $spear_vessel is "held">>', 'undead-reaction "Jordan"')],
      'Temple Sydney': [reaction('<<sydneyOptions>>', 'undead-reaction "Sydney"')],
      'Hospital Bed Examination': [reaction('<<if $passoutReason>>', 'undead-reaction "Harper"')],
      'Gwylan Talk Shop': [reaction('<<gwylanOptions>>', 'undead-reaction "Gwylan"')],
      'Robin Hug': [reaction('<<robinhug>>', 'undead-reaction "Robin"')],
      'Kylar Orphanage Cuddle': [reaction('<<if ($kylarenglish is undefined or $kylarenglish is 0) and $kylar.timer.love lte 0>>', 'undead-reaction "Kylar"')],
      'Whitney Home Intro 3 Bedroom Sit': [reaction(/<<link \[\[[^\]\r\n]+\|Whitney Home Intro 3 Return\]\]>>/, 'undead-reaction "Whitney"')],
      'Farm Rest': [reaction('<<if isLoveInterest("Alex")>>', 'undead-reaction "Alex"', 'applyafter')],
      'Eden Cuddle': [reaction('<<if Time.hour isnot 0>>', 'undead-reaction "Eden"')],
      'Avery Date 2': [reaction(/<<takeHandholdingVirginity "Avery" "romantic">>\s*<br><br>/, 'undead-reaction "Avery"', 'applyafter')],
      'Wolf Cave Bed': [reaction(/<<lstress>><<ltrauma>><<stress -10>><<trauma -10>>(?=\s*<<elseif \$wolfpackharmony gte 10>>)/, 'undead-reaction "Black Wolf"', 'applyafter')]
    }
  });
}
