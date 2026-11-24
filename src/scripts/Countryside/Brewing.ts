export default function Brewing(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-ghostbrew-home-link', passage: 'Bedroom' });
  maplebirch.tool.inject({
    widgetPassage: {
      'Gwylan Widgets': [{ src: '<<gwylanOptionsService>>', applyafter: '\n\t\t\t<<deadwood-reblooms-brewing-options>>', expected: 1 }],
      'Widgets Journal': [
        {
          // 两种菇酒已有获取途径，与其他可学配方一同计入原版日志。
          srcmatchgroup: /<<if ((?:setup\.foodstuff\[_foodstuffKeys\[_i\]\]|_recipeItem)\.recipe) and \1\.difficulty lt 5>>(?:[ \t]+\/\*[^\r\n]*?\*\/)?/g,
          to: '<<if $1 and ($1.difficulty lt 5 or ["ghostbrew", "wolfbrew"].includes(_foodstuffKeys[_i]) or $foodstuff[_foodstuffKeys[_i]]?.knows_recipe)>>',
          expected: 2
        }
      ]
    }
  });
}
