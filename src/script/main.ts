import LifeSimulation from './LifeSimulation';
import Romance from './Romance';
import CelestialAnomalies from './CelestialAnomalies';
import DeadwoodReblooms from './DeadwoodReblooms/Options';
import Clothes from './DeadwoodReblooms/Clothes';
import Breakthroughs from './Breakthroughs';
import Finance from './Finance';
import Temple from './Temple';
import MoreTransformations from './MoreTransformations';

DeadwoodReblooms(maplebirch);
Clothes(maplebirch);
if (maplebirch.get('LongerCombat')) maplebirch.tool.addTo('Options', 'deadwood-reblooms-longer-combat-options');
if (maplebirch.get('CelestialAnomalies')) CelestialAnomalies(maplebirch);
if (maplebirch.get('Breakthroughs')) Breakthroughs(maplebirch);
if (maplebirch.get('Finance')) Finance(maplebirch);
if (maplebirch.get('LifeSimulation')) LifeSimulation(maplebirch);
if (maplebirch.get('Romance')) Romance(maplebirch);
if (maplebirch.get('Temple')) Temple(maplebirch);
if (maplebirch.get('MoreTransformations')) MoreTransformations(maplebirch);

// 原版用套装名和古董名拼接目标，只给本模组提供的对话加前缀。
const dialogue = '(Story.has("Deadwood Reblooms " + $&) ? "Deadwood Reblooms " : "") + $&';
maplebirch.tool.inject({
  widgetPassage: {
    'Gwylan Widgets': [{ srcmatchgroup: /`Gwylan Talk Clothes `\+ _incomingPassageText/g, to: dialogue, expected: 2 }],
    'Widgets Museum': [{ srcmatch: /`Museum `\+ _museumAntiqueText\[_labelM\]\.name/, to: dialogue, expected: 1 }]
  }
});
