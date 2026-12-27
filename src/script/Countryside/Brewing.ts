export default function Brewing(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-brewing-home-links', passage: 'Bedroom' });
  maplebirch.tool.macro.after('gwylanOptionsService', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-brewing-options>>');
  });
  maplebirch.tool.inject({
    widgetPassage: {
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
