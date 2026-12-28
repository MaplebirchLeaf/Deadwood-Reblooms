import Inquiry from '../module/StreetLife/Inquiry';
import Grant from './StreetLife/Grant';

export default function StreetLife(core: typeof maplebirch): void {
  const { tool } = core;
  Inquiry.register(core);
  const street = core.get('StreetLife');
  if (!street) return;
  Grant(core);
  tool.addTo('Journal', 'deadwood-reblooms-street-journal');
  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-raid-trail-site', passage: 'Town Hall Wait' },
    { widget: 'deadwood-reblooms-street-site', passage: ['Docks', 'Hospital Foyer'] },
    { widget: 'deadwood-reblooms-street-bounty-site', passage: ['Smuggler Pub', 'Town Hall', 'Tailor Shop', 'School Library'] }
  );
  tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-street-station'], passage: 'Police Station' });
  tool.macro.before('skul_dock_nav', function () {
    if (street.heist.open) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-warehouse>>');
  });
  // 原版有插曲或人已经离场时，不会进入人物菜单。
  tool.macro.before('landryoptions', function () {
    if (V.passage === 'Pub Landry' && street.available && street.landry) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-landry>>');
  });
  tool.macro.before('smuggler_pub_wren', function () {
    if (street.available && street.wren) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-wren>>');
  });
  // 等原版放行，街头事件和咖啡馆闭店时不能绕过剧情。
  tool.macro.before('laddericon', function () {
    if (V.passage === 'Industrial Alleyways') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-site>>');
  });
  tool.macro.before('merpiericon', function () {
    if (V.passage === 'Mer Street' && V.StreetLife.slip === 'worker' && street.available) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-witness>>');
  });
  tool.macro.before('clifficon', function () {
    if (V.passage === 'Ocean Breeze' && street.available && street.jobs.cafe) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-cafe>>');
  });
  if (core.get('Finance')) {
    for (const [macro, site] of [
      ['deadwood-reblooms-finance-navigation', 'Deadwood Reblooms Financial Centre'],
      ['deadwood-reblooms-casino-balance', 'Deadwood Reblooms Finance Casino']
    ]) {
      tool.macro.after(macro, function () {
        if (V.passage !== site || !street.available) return;
        if (V.StreetLife.bounty) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-street-bounty-site>>');
        const id = V.StreetLife.raid?.id;
        if (site === 'Deadwood Reblooms Finance Casino') {
          new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raid-tables-recall>>');
          if (id === 'box' || id === 'casino') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raid-tables-site>>');
        } else if (id === 'bank') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raid-vault-site>>');
      });
    }
  }
}
