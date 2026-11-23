export default function Brewing(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.inject({
    widgetPassage: {
      'Gwylan Widgets': [{ src: '<<gwylanOptionsService>>', applyafter: '\n\t\t\t<<deadwood-reblooms-ghostbrew-lesson-link>>', expected: 1 }],
      'Widgets Journal': [
        {
          // DoLX 自带两种菇酒的教授场景，原版只由本模组教授幽灵菇酒。
          srcmatchgroup: /<<if ((?:setup\.foodstuff\[_foodstuffKeys\[_i\]\]|_recipeItem)\.recipe) and \1\.difficulty lt 5>>(?:[ \t]+\/\*[^\r\n]*?\*\/)?/g,
          to: '<<if $1 and ($1.difficulty lt 5 or _foodstuffKeys[_i] is "ghostbrew" or (_foodstuffKeys[_i] is "wolfbrew" and Story.has("Gwylan Brewing Lesson")) or $foodstuff[_foodstuffKeys[_i]]?.knows_recipe)>>',
          expected: 2
        }
      ]
    }
  });
}
