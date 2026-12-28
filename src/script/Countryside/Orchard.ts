import OrchardView from './Orchard/View';
import projects from '@/assets/Countryside/orchard/projects.json';
import { orchard_sites } from '@/module/Countryside/Orchard/Species';
import type { OrchardSite } from '@/module/Countryside/Orchard';

export default function Orchard(maplebirch: typeof window.maplebirch): void {
  const saleable = (key: string) => `maplebirch.get('Countryside').inventory.balance(${key}).spare`;
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-orchard-docks', passage: 'Docks' },
    { widget: 'deadwood-reblooms-farm-projects-next', passage: projects.map(project => project.passage) },
    { widget: 'deadwood-reblooms-alex-rest', passage: 'Farm Rest' }
  );

  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-farm-upgrades'], passage: 'Farm Upgrades' },
    { widget: [-1, 'deadwood-reblooms-farm-surplus'], passage: 'Farm Stock' },
    { widget: [-1, 'deadwood-reblooms-orchard-staff-link'], passage: 'Farm Still' },
    { widget: [-1, 'deadwood-reblooms-orchard-worker-recruitment'], passage: 'Pub' },
    { widget: [-1, 'deadwood-reblooms-orchard-regular-link'], passage: 'Stall Manage' }
  );

  // 摊位报价与成交之间可能变动库存，两处都扣除自留和订单用量。
  const limit = () => {
    V.stall_amount = Math.min(V.stall_amount, maplebirch.get('Countryside')!.inventory.balance(V.stall_foodstuff).spare);
  };
  maplebirch.tool.macro.before(
    'stall_inventory',
    () => {
      delete V.stall_expensive;
    },
    ':storyinit'
  );
  maplebirch.tool.macro.after('stall_update', limit, ':storyinit');
  maplebirch.tool.macro.wrap(
    'stall_sell',
    function (next) {
      limit();
      if (V.stall_amount > 0) return next();
    },
    ':storyinit'
  );
  // 原版为批售页面复制了库存。筛选和步进器读副本，确认时再查实物。
  maplebirch.tool.macro.before(
    'produceDisplayItems',
    () => {
      const { inventory } = maplebirch.get('Countryside')!;
      for (const type of Object.keys(T.foodstuffItems)) T.foodstuffItems[type].amount = inventory.balance(type).spare;
    },
    ':storyinit'
  );

  maplebirch.tool.onInit(() => {
    const met = window.gwylanRequestMet;
    const { inventory } = maplebirch.get('Countryside')!;
    window.gwylanRequestMet = () => {
      if (!met()) return false;
      const { event, items } = V.gwylan.request;
      if (event !== 'ingredients' && event !== 'recipe') return true;
      return items.every(({ name, need, category }: { name: string; need: number; category: string }) => (event === 'recipe' && category !== 'tending') || inventory.available(name) >= need);
    };
  });

  maplebirch.tool.inject({
    locationPassage: {
      'Farm Woodland Forage': [{ src: '$foodstuff["apple"].amount gte _requiredApples', to: `maplebirch.get('Countryside').inventory.available("apple") gte _requiredApples`, expected: 1 }]
    },
    widgetPassage: {
      'Farmers Centre Widgets': [
        { srcmatch: /(?:V\.|\$)foodstuff\[key\]\.amount > 250/g, to: '_foodstuffItems[key].amount >= 250', expected: 2 },
        { src: 'V.foodstuff[key].amount <= 250', to: '_foodstuffItems[key].amount < 250', expected: 1 },
        { srcmatch: /\$foodstuff\[_item\]\.amount/g, to: '_foodstuffItems[_item].amount', expected: 5 },
        { src: '<<numberStepper "_title" 0 {', to: '<<numberStepper "_title" $farmersProduce.toSell[_item] {', expected: 1 },
        { srcmatch: /<<if _value gt 0>>/g, to: `<<if _value gt 0 and _value lte ${saleable('_label')}>>`, expected: 2 }
      ],
      'Widgets Market': [
        {
          src: '<<if $foodstuff[_foodstuffKeys[_t]].amount gte 1>>',
          applybefore: `<<set _orchard_stall_stock to ${saleable('_foodstuffKeys[_t]')}>>`,
          expected: 1
        },
        { srcmatch: /\$foodstuff\[_foodstuffKeys\[_t\]\]\.amount/g, to: '_orchard_stall_stock', expected: 5 },
        {
          src: '<<printmoney `$_setupItem.shop.sell_price * $foodstuff[_args[0]].amount`>>',
          to: `<<set _orchard_stall_available to ${saleable('_args[0]')}>>
            <<printmoney \`$_setupItem.shop.sell_price * _orchard_stall_available\`>>
            <<if _orchard_stall_available lt $foodstuff[_args[0]].amount>> | <<lanSwitch 'Available to sell: ' '可出售：'>><<print _orchard_stall_available>><</if>>`,
          expected: 1
        }
      ],
      'Farm Widgets': [
        // 只扩展返回条件，保留原版 widget、农田返回链接和事件清理。
        {
          src: '<<if $bus is "farm_fields">>',
          to: '<<if $bus is "deadwood_orchard">><<deadwood-reblooms-orchard-event-return>><<elseif $bus is "farm_fields">>',
          expected: 1
        }
      ]
    }
  });

  // 由框架安排宏的安装时机，并把返回的地图节点插入输出。
  maplebirch.tool.defineS('deadwood-reblooms-orchard-map', (requested?: OrchardSite) => {
    const orchard = maplebirch.get('Countryside')?.orchard;
    if (!orchard) return;
    const site = requested ?? orchard.state.site;
    if (!Object.hasOwn(orchard_sites, site)) return;
    if (!orchard.available(site) && !(orchard_sites[site].home_passage && orchard.unlock(site))) return;
    orchard.advance();
    const root = document.createElement('div');
    new OrchardView(orchard, site, root);
    return root;
  });
}
