import { base, workshop } from '@/script/DeadwoodReblooms/Locations';
import Traits from './Finance/Traits';
import Portraits from './Finance/Portraits';
import Payments from './Finance/Payments';
import Casino from './Finance/Casino';
import Adrian from './Finance/Adrian';
import RealEstate from './Finance/Property/RealEstate';
import Orphanage from './Finance/Community/Orphanage';
import Donations from './Finance/Community/Donations';
import CompanyAvery from './Finance/Company/Avery';
import CompanyAscension from './Finance/Company/Ascension';
import Insurance from './Finance/Insurance';

export default function Finance(maplebirch: typeof window.maplebirch): void {
  Casino(maplebirch);
  Traits(maplebirch);
  Portraits(maplebirch);
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-finance-notes');
  maplebirch.get('Finance')!.debug.register();
  maplebirch.tool.patch.location.configure('deadwood_reblooms_factory', { folder: 'workshop', ...workshop }, { overwrite: true });
  CompanyAvery(maplebirch);
  CompanyAscension(maplebirch);
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-laboratory-contact'], passage: ['Farm Still', 'Adult Shop Approach Sirris', 'Adult Shop Approach Sydney'] },
    { widget: [-1, 'deadwood-reblooms-company-registration-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-company-office-link'], passage: 'Office Lobby' }
  );
  Insurance(maplebirch);
  maplebirch.tool.macro.before('landryoptions', function () {
    if (V.passage === 'Pub Landry') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-scandal-contact>>');
  });
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-laboratory-contact', passage: ['Riding School', 'Hospital Foyer'] },
    { widget: 'deadwood-reblooms-quinn-summons', passage: ['Town Hall Wait', 'High Street'] },
    { widget: 'deadwood-reblooms-rural-entry', passage: 'Riding School' },
    { widget: 'deadwood-reblooms-scandal-entry', passage: ["Head's Office", 'Industrial Alleyways'] },
    { widget: 'deadwood-reblooms-underworld-pub', passage: ['Smuggler Pub', 'Smuggler Pub Wren'] },
    { widget: 'deadwood-reblooms-finance-paper-street', passage: ['High Street', 'Danube Street'] },
    { widget: 'deadwood-reblooms-finance-paper-loft', passage: 'Orphanage Loft Reading Nook 2' }
  );

  // 通过框架补丁注册原版天气侧栏地点，base 元素必须提供 image 字段。
  maplebirch.tool.patch.location.configure(
    'financial_centre',
    {
      folder: 'financial-centre',
      base,
      // 完整 32×45 灯层保留顶楼窗，底图夜色由原版天气渲染器统一叠加。
      emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#b5d5efb0', size: 2, intensity: 0.6, blur: 0.2 },
      weather: {
        fogDistributionCurve: 1.2,
        rainSplashEnabled: true,
        fogEnabled: true,
        groundBounds: {
          splashes: { top: 7, bottom: 0 },
          fog: { top: 15, bottom: 0 }
        }
      }
    },
    { overwrite: true }
  );

  // 原版只有进入正常街道导航时才绘制地图，避免剧情中插入离场链接。
  const streets = [
    'Elk Street',
    'Connudatus Street',
    ...maplebirch
      .get('Finance')!
      .realEstate.properties.map(house => house.street)
      .filter(street => street.endsWith(' Street'))
  ];
  maplebirch.tool.macro.before('map', () => {
    if (streets.includes(maplebirch.passage.title)) T.finance_street = true;
  });
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-finance-street', passage: streets });
  Payments(maplebirch);

  // 通过链接区向贝利办公室添加自愿授权入口，不修改原版 passage 源码。
  maplebirch.tool.addTo('CustomLinkZone', {
    widget: [0, 'deadwood-reblooms-finance-bailey-bank-option'],
    passage: "Bailey's Office"
  });

  // 开户后在地点说明显示银行余额、欠款提醒和付款方式。
  maplebirch.tool.addTo('CaptionDescription', 'deadwood-reblooms-finance-caption');

  Adrian(maplebirch);
  RealEstate(maplebirch);
  Orphanage(maplebirch);
  Donations(maplebirch);
}
