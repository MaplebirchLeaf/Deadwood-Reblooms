import Food, { type Portion } from '@/module/Resolve/Food';
import Activity from './Resolve/Activity';
import Meals from './Resolve/Meals';
import Journal from './Resolve/Journal';

export default function Resolve(core: typeof maplebirch): void {
  const { tool } = core;
  const resolve = core.get('Resolve')!;
  tool.defineS('deadwood-reblooms-nutrition', (source: string | Portion, view?: 'journal') => {
    if (!resolve.active || V.settings.blindStatsEnabled) return;
    const meal = typeof source === 'string' ? resolve.food.profile(source)! : source;
    const hint = document.createDocumentFragment();
    for (const stat of ['satiety', 'hydration'] as const) {
      const amount = Math.clamp(meal[stat], -V.Resolve[stat], 1000 - V.Resolve[stat]);
      if (!amount) continue;
      const label = stat === 'satiety' ? lanSwitch('Satiety', '饱腹') : lanSwitch('Hydration', '饮水');
      const size = Math.min(3, Math.ceil(Math.abs(amount) / 150));
      hint.append(tool.macro.statChange(label, Math.sign(amount) * size, amount > 0 ? 'green' : 'red'));
    }
    const discomfort = Food.discomfort(meal);
    if (V.gamemode === 'soft' && discomfort) new core.SugarCube.Wikifier(hint, '<<gstress>>');
    else if ((discomfort || meal.pain) && !core.get('MoreTransformations')?.undead.active) new core.SugarCube.Wikifier(hint, '<<gpain>>');
    if (view === 'journal') {
      const extras = (meal.drunk ? '<<gdrunk>>' : '') + (meal.stress ? '<<lstress>>' : '') + (meal.tiredness ? '<<ltiredness>>' : '');
      if (extras) new core.SugarCube.Wikifier(hint, extras);
      // 日志按项换行，不带原版行内角标前的竖线。
      hint.replaceChildren(...hint.children);
    }
    return hint;
  });
  Activity(core, resolve);
  Journal(core, resolve.food);

  tool.addTo('CaptionAfterDescription', 'deadwood-reblooms-resolve-conditions');
  tool.addTo('DegreesBonusDisplay', "deadwood-reblooms-resolve-modifier 'physique' _physiqueConfig");
  tool.addTo('SkillsBonusDisplay', "deadwood-reblooms-resolve-modifier 'athletics' _athleticsConfig");
  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-resolve-consult', passage: 'Hospital Foyer' });
  tool.addTo('StatusBar', 'deadwood-reblooms-resolve-status');
  tool.addTo('MobileStats', "deadwood-reblooms-resolve-conditions 'mobile'", "deadwood-reblooms-resolve-status 'mobile'");
  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-kitchen-meal', passage: 'Soup Kitchen' });
  tool.macro.before(
    'kitchenDisplay',
    function () {
      if (V.passage === 'Kitchen') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-kitchen-meal>>');
    },
    ':storyinit'
  );
  Meals(core, resolve);
}
