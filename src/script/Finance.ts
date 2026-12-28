import Traits from './Finance/Traits';
import Portraits from './Finance/Portraits';
import Payments from './Finance/Payments';
import Casino from './Finance/Casino';
import Adrian from './Finance/Adrian';
import RealEstate from './Finance/Property/RealEstate';
import Orphanage from './Finance/Community/Orphanage';
import Donations from './Finance/Community/Donations';
import Industry from './Finance/Industry/Industry';
import Company from './Finance/Company/Company';
import Insurance from './Finance/Insurance';

export default function Finance(maplebirch: typeof window.maplebirch): void {
  Casino(maplebirch);
  Traits(maplebirch);
  Portraits(maplebirch);
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-finance-notes');
  maplebirch.get('DeadwoodReblooms')!.debug.register('Finance', {
    title: ['Finance', '金融'],
    journal: "<<run maplebirch.get('Finance').debug.journal()>>",
    traits: "<<deadwood-reblooms-debug-finance 'traits'>>",
    tests: [
      ['Rebuke tentacles', '呵斥触手', "<<deadwood-reblooms-debug-finance 'rebuke'>>"],
      ['Elite account', '至臻账户', "<<deadwood-reblooms-debug-finance 'private'>>"],
      ['Financial centre', '金融中心', "<<deadwood-reblooms-debug-finance 'centre'>>"],
      ['Adrian’s missing £50', '阿德里安的五十镑差额', "<<deadwood-reblooms-debug-finance 'adrian-till'>>"],
      ['Adrian’s unease', '阿德里安的顾虑', "<<deadwood-reblooms-debug-finance 'adrian-risk'>>"],
      ['Adrian’s flat', '阿德里安的公寓', "<<deadwood-reblooms-debug-finance 'adrian-flat'>>"],
      ['A date with Adrian', '阿德里安约会', "<<deadwood-reblooms-debug-finance 'adrian-date'>>"],
      ['Living with Adrian', '与阿德里安同住', "<<deadwood-reblooms-debug-finance 'adrian-home'>>"],
      ['Avery at home after dinner out', '艾弗里 · 餐厅约会后', "<<deadwood-reblooms-debug-finance 'avery-dinner'>>"],
      ['Gambling room', '赌馆', "<<deadwood-reblooms-debug-finance 'casino'>>"],
      ['Lounge at 23:55', '赌馆休息区 · 23:55', "<<deadwood-reblooms-debug-finance 'lounge'>>"],
      ['Science class and library', '科学课与图书馆', "<<deadwood-reblooms-debug-finance 'donation-school'>>"],
      ['Try the monitor', '医院试用监护仪', "<<deadwood-reblooms-debug-finance 'donation-hospital'>>"],
      ['Soup kitchen shifts', '施粥所帮工与换班', "<<deadwood-reblooms-debug-finance 'donation-temple'>>"],
      ['Orphanage towels', '孤儿院分毛巾', "<<deadwood-reblooms-debug-finance 'donation-orphanage'>>"],
      ['Glide from the balcony', '二层阳台 · 尝试滑翔', "<<deadwood-reblooms-debug-finance 'glide'>>"],
      ['Fly from the roof', '商业街屋顶 · 飞往街道', "<<deadwood-reblooms-debug-finance 'flight'>>"],
      ['Sluice Manor', '水闸庄园', "<<deadwood-reblooms-debug-finance 'sluice'>>"],
      ['Lakeside Manor', '湖畔庄园', "<<deadwood-reblooms-debug-finance 'lakeside'>>"],
      ['Credit card repayment', '信用卡还款', "<<deadwood-reblooms-debug-finance 'bank-payment'>>"],
      ['Limit orders', '证券挂单', "<<deadwood-reblooms-debug-finance 'securities-order'>>"],
      ['Buy a property', '购买房产', "<<deadwood-reblooms-debug-finance 'purchase'>>"],
      ['Property management', '物业管理', "<<deadwood-reblooms-debug-finance 'management'>>"],
      ['Rental claim', '出租房理赔', "<<deadwood-reblooms-debug-finance 'rental-leak'>>"],
      ['Lease or buy a workshop', '承包与购厂', "<<deadwood-reblooms-debug-finance 'factory-purchase'>>"],
      ['Workshop orders', '工厂接单', "<<deadwood-reblooms-debug-finance 'factory-orders'>>"],
      ['Processing and sales', '加工与销售', "<<deadwood-reblooms-debug-finance 'factory-lab'>>"],
      ['Factory floor', '工厂车间', "<<deadwood-reblooms-debug-finance 'factory-work'>>"],
      ['Insured repairs', '工厂维修理赔', "<<deadwood-reblooms-debug-finance 'factory-repair'>>"],
      ['Unpaid wages', '工厂欠薪', "<<deadwood-reblooms-debug-finance 'factory-payroll'>>"],
      ['Supply and collection', '供货与催款', "<<deadwood-reblooms-debug-finance 'company-contract'>>"],
      ['Apply for listing', '公司上市', "<<deadwood-reblooms-debug-finance 'company-listing'>>"],
      ['Corporate expansion', '企业扩张', "<<deadwood-reblooms-debug-finance 'company-expansion'>>"],
      ['Appoint the CEO', '首席执行官任命', "<<deadwood-reblooms-debug-finance 'company-appointment'>>"],
      ['Reserve a joint order', '预约联合供货', "<<deadwood-reblooms-debug-finance 'company-reserve'>>"],
      ['Supply order', '联合供货', "<<deadwood-reblooms-debug-finance 'company-supply'>>"],
      ['Skyscraper funding', '摩天大楼出资与赶工', "<<deadwood-reblooms-debug-finance 'company-tower'>>"],
      ['The Elk’s Gift · all leads', '麋鹿恩赐 · 带齐线索赴宴', "<<deadwood-reblooms-debug-finance 'ritual'>>"],
      ['The Elk’s Gift · no leads', '麋鹿恩赐 · 无线索赴宴', "<<deadwood-reblooms-debug-finance 'ritual-blind'>>"],
      ['The Elk’s Gift · Harper’s question', '麋鹿恩赐 · 哈珀把脉', "<<deadwood-reblooms-debug-finance 'ritual-pulse'>>"],
      ['The Elk’s Gift · night lorries', '麋鹿恩赐 · 雷米的夜班车', "<<deadwood-reblooms-debug-finance 'ritual-freight'>>"],
      ['The Elk’s Gift · Bailey’s call', '麋鹿恩赐 · 只听过贝利的电话', "<<deadwood-reblooms-debug-finance 'ritual-bailey'>>"],
      ['The Elk’s Gift · visit Harper after refusing', '麋鹿恩赐 · 拒绝把脉后再见哈珀', "<<deadwood-reblooms-debug-finance 'ritual-harper'>>"],
      ['The Elk’s Gift · Harper remembers the missing pulse', '麋鹿恩赐 · 哈珀提起那晚没有脉搏的事', "<<deadwood-reblooms-debug-finance 'ritual-still'>>"],
      ['Vote on a dividend', '董事会分红', "<<deadwood-reblooms-debug-finance 'company-dividend'>>"]
    ]
  });
  Industry(maplebirch);
  Company(maplebirch);
  Insurance(maplebirch);
  maplebirch.tool.macro.before('landryoptions', function () {
    if (V.passage === 'Pub Landry') new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-scandal-contact>>');
  });
  maplebirch.tool.addTo(
    'BeforeLinkZone',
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
      base: {
        default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
        snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
        night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
        snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
      },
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
