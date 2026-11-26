import { wrap } from '../../compat/Framework';
import OrchardView from './Orchard/View';
import Kitchen from './Orchard/Kitchen';
import { species, type OrchardSpecies } from '../../modules/Countryside/Orchard/Species';

export default function Orchard(maplebirch: typeof window.maplebirch): void {
  Kitchen(maplebirch);
  const stallStock = (key: string) => `maplebirch.get('Countryside').orchard.unpromisedFruit(${key})`;
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-farm-projects-link', passage: 'Farm Upgrades' },
    { widget: 'deadwood-reblooms-farm-partnership-link', passage: ['Farm Upgrades', 'Farm Stock'] },
    { widget: 'deadwood-reblooms-alex-gift-response', passage: 'Alex Gifts' },
    { widget: 'deadwood-reblooms-orchard-freight-links', passage: ['Docks', 'Deadwood Reblooms Transport Menu'] }
  );
  maplebirch.tool.patch.traits.add({
    title: 'Special Traits',
    name: () => maplebirch.t('deadwood-reblooms:orchard:trait:supplier:name'),
    colour: 'green',
    has: () => !!V.Countryside?.orchard && V.Countryside.orchard.orders_completed >= 3 && V.Countryside.orchard.contracts_completed >= 3,
    text: () => maplebirch.t('deadwood-reblooms:orchard:trait:supplier:text')
  });
  maplebirch.tool.patch.traits.add({
    title: 'Special Traits',
    name: () => maplebirch.t('deadwood-reblooms:orchard:trait:winemaker:name'),
    colour: 'green',
    has: () => !!maplebirch.get('Countryside')?.orchard.winery.skilled,
    text: () => maplebirch.t('deadwood-reblooms:orchard:trait:winemaker:text')
  });

  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: 'deadwood-reblooms-alex-break-link', passage: ['Farm Cottage', 'Farm Rest'] },
    { widget: [-1, 'deadwood-reblooms-orchard-staff-link'], passage: 'Farm Still' },
    { widget: [-1, 'deadwood-reblooms-orchard-worker-recruitment'], passage: 'Pub' },
    { widget: [-1, 'deadwood-reblooms-orchard-regular-link'], passage: 'Stall Manage' }
  );

  // 回执在本次页面显示完后清除，不能带进稍后的遭遇或下一次进园。
  maplebirch.on(':passagedisplay', () => {
    const orchard = maplebirch.get('Countryside')?.orchard;
    if (orchard) orchard.notice = undefined;
  });

  // 在原版普通菜单分支调用入口，昏倒、袭击和强制剧情不会执行这些宏。
  maplebirch.tool.inject({
    locationPassage: {
      'Temple Garden': [
        // 在神殿花园的普通离开选项前追加果园入口。
        {
          srcmatch: /<<wolficon>>(?=\s*<<link\s+\[\[[^\]\r\n]*\|Temple\]\]>>)/,
          applybefore: "<<deadwood-reblooms-orchard-entry 'temple'>>",
          expected: 1
        }
      ],
      'Farm Fields': [
        // 原版农田说明结束后才显示果园入口，与农田的耕作信息分开。
        {
          srcmatch: /<<getouticon>>(?=\s*<<link\s+\[\[[^\]\r\n]*\|Farm Work\]\]>>)/,
          applybefore: "<<deadwood-reblooms-orchard-entry 'farm'>>",
          expected: 1
        }
      ],
      'Farm Upgrades': [
        // 农场建设菜单也能商量开园，沿用田地入口的进度、日程和安全检查。
        {
          src: '<<getouticon>>',
          applybefore: "<<deadwood-reblooms-orchard-entry 'farm'>>",
          expected: 1
        }
      ],
      Supermarket: [
        // 在原版货架前追加已解锁种子的购买选项。
        {
          src: '<<supermarketDisplay "supermarket">>',
          applybefore: '<<deadwood-reblooms-orchard-seed-shop>>',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Market': [
        { src: '<<set $foodstuff_inventory to []>>', applyafter: '<<unset $stall_expensive>>', expected: 1 },
        {
          src: '<<if $foodstuff[_foodstuffKeys[_t]].amount gte 1>>',
          applybefore: `<<set _orchard_stall_stock to ${stallStock('_foodstuffKeys[_t]')}>>`,
          expected: 1
        },
        { srcmatch: /\$foodstuff\[_foodstuffKeys\[_t\]\]\.amount/g, to: '_orchard_stall_stock', expected: 5 },
        {
          srcmatch: /<<if \$stall_amount gte \$foodstuff\[\$stall_foodstuff\]\.amount>>\s*<<set \$stall_amount to clone\(\$foodstuff\[\$stall_foodstuff\]\.amount\)>>\s*<<\/if>>/,
          to: `<<set $stall_amount to Math.min($stall_amount, ${stallStock('$stall_foodstuff')})>>`,
          expected: 1
        },
        {
          src: '<<widget "stall_sell">>',
          applyafter: `<<set $stall_amount to Math.min($stall_amount, ${stallStock('$stall_foodstuff')})>><<if !($stall_amount gt 0)>><<exit>><</if>>`,
          expected: 1
        },
        {
          src: '<<printmoney `$_setupItem.shop.sell_price * $foodstuff[_args[0]].amount`>>',
          to: `<<set _orchard_stall_available to ${stallStock('_args[0]')}>>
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

  // 保留原版宏的参数、输出和逻辑，只在采摘成功或花园取得酸橙后检查种源。
  for (const name of ['tending_pick', 'wearProp'] as const) {
    wrap(maplebirch, name, function (next) {
      const type = this.args[0];
      const before = V.foodstuff[type]?.amount ?? 0;
      const result = next();
      const orchard = maplebirch.get('Countryside')?.orchard;
      if (!orchard || typeof type !== 'string') return result;
      const source = name === 'tending_pick' ? 'pick' : 'garden';
      if (source === 'pick' ? (V.foodstuff[type]?.amount ?? 0) <= before : type !== 'lime' || !maplebirch.passage.title.startsWith('Temple Garden')) return result;
      if (!orchard.discover(type, source)) return result;
      const data = species[type as OrchardSpecies];
      const text = document.createElement('span');
      text.className = 'gold';
      text.textContent = lanSwitch(` You save some ${data.name[0].toLowerCase()} seeds for the orchard.`, ` 你留下了一些${data.name[1]}种子，可以带去果园播种。`);
      this.output.append(text);
      return result;
    });
  }

  // 由框架安排宏的安装时机，并把返回的地图节点插入输出。
  maplebirch.tool.defineS('deadwood-reblooms-orchard-map', () => {
    const orchard = maplebirch.get('Countryside')?.orchard;
    if (!orchard) return;
    const site = orchard.state.site;
    if (!['temple', 'farm', 'shrine'].includes(site) || !orchard.available(site)) return;
    orchard.advance();
    const root = document.createElement('div');
    new OrchardView(orchard, site, root);
    return root;
  });
}
