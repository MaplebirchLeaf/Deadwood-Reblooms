type Destination = readonly [passage: string, english: string, chinese: string, vanilla?: true];

const destinations = {
  Finance: [
    ['Financial Centre', 'Financial Centre', '金融中心'],
    ['Financial Centre Bank', 'Banking', '银行业务'],
    ['Financial Centre ATM', 'Cash machine', '自动柜员机'],
    ['Financial Centre Securities', 'Securities', '证券交易'],
    ['Insurance Office', 'Insurance', '保险业务'],
    ['Property Office', 'Estate Agency', '房产业务'],
    ['Factory', 'Factory yard', '厂房院落'],
    ['Office Lobby', 'Office building', '办公大楼', true],
    ['Donations', 'Donations desk', '募捐处']
  ],
  StreetLife: [
    ['Street Jobs', 'Landry’s Jobs', '兰德里委托'],
    ['Street Bounties', 'Bounty Board', '悬赏告示板'],
    ['Street Weapon Shop', 'Equipment Seller', '装备卖家'],
    ['Smuggler Pub', 'Smuggler’s Pub', '走私者酒吧', true],
    ['Farm Road 1', 'Farm road', '农场公路', true]
  ],
  Transport: [
    ['Transport Motors', 'Harvest Motors', '丰收街车行'],
    ['Transport School', 'Driving School', '驾校'],
    ['Transport Taxi', 'Taxi Desk', '出租车柜台'],
    ['Transport Repair', 'Vehicle workshop', '载具维修处'],
    ['Mer Landing', 'Mer Pier passenger landing', '梅尔码头客船泊位']
  ],
  LifeSimulation: [
    ['Life Simulation Gym', 'Gym', '健身房'],
    ['Body Growth Clinic', 'Body Clinic', '体型门诊'],
    ['Life Simulation Casino', 'Gambling room', '赌馆'],
    ['School Council', 'Student council room', '学生会室'],
    ['School Library', 'School library', '学校图书馆', true]
  ],
  Countryside: [
    ['Orchard', 'Fruit garden', '果圃'],
    ['Orchard Winery', 'Orchard winery', '果园酿酒间'],
    ['Farm Upgrades', 'Farm upgrades and accounts', '农场工程与账目', true],
    ['Remy Estate', 'Remy’s estate', '雷米庄园']
  ],
  Resolve: [
    ['Ocean Breeze', 'Ocean Breeze', '海风咖啡馆', true],
    ['Canteen', 'School canteen', '学校食堂', true]
  ],
  CelestialAnomalies: [['Lake Shore', 'Lake shore', '湖岸', true]],
  MoreTransformations: [
    ['Coldmoon Harbour', 'Coldmoon Harbour', '寒月港湾'],
    ['Raven Shrine', 'Darkfeather Shrine', '黯羽神社']
  ]
} satisfies Record<string, readonly Destination[]>;

const title = ['Deadwood Reblooms', '枯木逢春'] as const;
const tab = 'debugDeadwood';
const views = [
  ['journal-preview', 'Preview the full journal', '预览完整日志'],
  ['products', 'Show journal products', '查看日志产品'],
  ['statistics', 'Show mod statistics', '查看模组统计']
] as const;

type Sample = readonly [id: string, english: string, chinese: string, ...modules: (keyof typeof destinations | 'Equipment' | 'Temple' | 'Romance')[]];
const samples: readonly Sample[] = [
  ['food', 'Give food samples', '添加食物样品', 'Resolve'],
  ['equipment', 'Give equipment samples', '添加装备样品', 'Equipment'],
  ['phone-gift', 'Phone: give Robin a handset', '手机·当面送给罗宾', 'Equipment', 'Romance'],
  ['pirate-outfit', "Try on the captain's outfit", '试穿船长套装', 'Equipment'],
  ['dread', 'Test dread', '测试恐惧', 'Resolve'],
  ['fascination', 'Test fascination', '测试入迷', 'Resolve'],
  ['hungry', 'Test hunger and thirst', '测试饥饿与口渴', 'Resolve'],
  ['nutrition-overlap', 'Test fatigue from hunger and thirst', '测试饥渴叠加疲劳', 'Resolve'],
  ['fishing', 'Test fishing bait and dread', '测试鱼饵与恐惧栏', 'Resolve'],
  ['workday', 'Go to a weekday morning', '跳到工作日上午'],
  ['handover', 'Test a cargo handover', '测试货物交接', 'StreetLife'],
  ['deadline', 'Test a handover near its deadline', '测试临到期交接', 'StreetLife'],
  ['history-archive', 'History exhibition: archives', '历史展览·查档', 'LifeSimulation'],
  ['history-lake', 'History exhibition: lake survey', '历史展览·湖岸勘察', 'LifeSimulation'],
  ['history-draft', 'History exhibition: draft', '历史展览·拟稿', 'LifeSimulation'],
  ['history-exhibition', 'History exhibition: presentation', '历史展览·开展', 'LifeSimulation'],
  ['orchard-harvest', 'Fruit garden: fruit ready to pick', '果圃·果树成熟', 'Countryside'],
  ['orchard-quince', 'Fruit garden: quince harvest', '果圃·榅桲采收', 'Countryside'],
  ['berry-harvest', 'Berry beds: blueberry harvest', '浆果畦·蓝莓采收', 'Countryside'],
  ['woodland-start', 'Woodland: starting out', '林地·从零开始', 'Countryside'],
  ['woodland-harvest', 'Woodland: hives and mushrooms', '林地·蜂箱与菌床', 'Countryside'],
  ['mushroom-harvest', 'Mushroom bed: harvest', '菌床·蘑菇采收', 'Countryside'],
  ['blueberry-kitchen', 'Kitchen: blueberry porridge', '厨房·蓝莓燕麦粥', 'Countryside'],
  ['orchard-quince-kitchen', 'Kitchen: quince jam and reserved fruit', '厨房·榅桲果酱与订单', 'Countryside'],
  ['orchard-contract', 'Fruit garden: order ready to deliver', '果圃·订单交付', 'Countryside'],
  ['orchard-shortage', 'Fruit garden: fruit shortfall', '果圃·订单缺货', 'Countryside'],
  ['orchard-wine', 'Orchard: wine ready to bottle', '果圃·果酒装瓶', 'Countryside'],
  ['orchard-fermenting', 'Winery: a batch still fermenting', '酿酒间·发酵中的果酒', 'Countryside'],
  ['bank-payment', 'Bank: repayments due', '银行·还款账单', 'Finance'],
  ['securities-order', 'Securities: place a limit order', '证券·限价委托', 'Finance'],
  ['factory-payroll', 'Factory: wages overdue', '工厂·欠薪', 'Finance'],
  ['rental-leak', 'Insurance: rental leak claim', '保险·漏水理赔', 'Finance'],
  ['motor-renewal', 'Insurance: renew a vehicle policy', '保险·车险续保', 'Transport', 'Finance'],
  ['cab-ride', 'Phone: call a taxi from Domus Street', '手机·在宅邸街叫车', 'Transport', 'Equipment'],
  ['manor-purchase', 'Property desk: buy a manor for restoration', '房产柜台·买下待修庄园', 'Finance'],
  ['glasshouse', 'Lakeside Manor: plant in the glasshouse', '湖畔庄园·花房种植', 'Finance', 'Countryside'],
  ['company-listing', 'Company: apply for listing', '公司·申请上市', 'Finance'],
  ['company-supply', 'Company: sign a joint supply order', '公司·联合供货', 'Finance'],
  ['company-dividend', 'Board: vote on a dividend', '董事会·表决分红', 'Finance'],
  ['mason-sketch', 'Mason: check the shoreline sketch', '梅森·瀑布边看草图', 'Romance'],
  ['wren-receipt', 'Wren: the dock receipt', '伦恩·码头收据', 'Romance', 'StreetLife'],
  ['gym-partner', 'Gym: train with Whitney', '健身房·与惠特尼同练', 'LifeSimulation'],
  ['temple-quarters', 'Temple: clean the quarters', '神殿·宿舍轮值', 'Temple'],
  ['temple-kitchen', 'Temple: help River', '神殿·施粥所轮值', 'Temple'],
  ['temple-archive', 'Temple: the scriptorium records', '神殿·抄写室查档', 'Temple'],
  ['temple-witness', 'Temple: the spear of Virgo', '神殿·为维戈之矛作证', 'Temple'],
  ['offshore-catch', 'Liner: a small catch with animal traits', '邮轮·转化后钓到小鱼', 'Transport'],
  ['road-test', 'Driving school: road test', '驾校·汽车路考', 'Transport'],
  ['moor-bike', 'Transport: off-road motorcycle', '交通·越野摩托', 'Transport'],
  ['robin-stall', 'Robin: after helping with the lemonade stand', '罗宾·帮过柠檬水摊后', 'Romance'],
  ['robin-permit', 'Robin: town hall after school', '罗宾·放学后办证', 'Romance'],
  ['robin-tutor', 'Robin: an evening lesson', '罗宾·放学后做家教', 'Romance'],
  ['robin-shift', "Robin's shop: work together", '罗宾饮品店·一起看店', 'Romance'],
  ['robin-shop', "Robin's shop: restocking", '罗宾饮品店·补货', 'Romance'],
  ['robin-temple', 'Robin: talk about the temple', '罗宾·谈谈神殿', 'Romance', 'Temple'],
  ['robin-trial', 'Robin: morning of the trial', '罗宾·试炼当天', 'Romance', 'Temple'],
  ['robin-rebook', 'Robin: missed the trial', '罗宾·错过试炼后改约', 'Romance', 'Temple'],
  ['robin-vigil', 'Robin: Sunday vigil', '罗宾·周日守夜', 'Romance', 'Temple'],
  ['robin-pew', 'Robin: on the temple pew', '罗宾·神殿长椅', 'Romance', 'Temple'],
  ['robin-belief', 'Robin: faith', '罗宾·坚定信仰', 'Romance', 'Temple'],
  ['robin-doubt', 'Robin: doubts', '罗宾·信仰动摇', 'Romance', 'Temple'],
  ['choir-practice', 'Choir: rehearse with Robin', '唱诗班·和罗宾合练', 'Temple', 'Romance'],
  ['choir-mass', 'Choir: Sunday mass with Robin', '唱诗班·周日弥撒', 'Temple', 'Romance'],
  ['kylar-manor', 'Kylar: evening at the manor', '凯拉尔·庄园的傍晚', 'Romance'],
  ['kylar-garden', 'Kylar: morning in the garden', '凯拉尔·清晨的花园', 'Romance'],
  ['sydney-visit', "Sydney's visit: before midnight", '悉尼家访·午夜前', 'Romance'],
  ['sydney-late', "Sydney's visit: after midnight", '悉尼家访·午夜后', 'Romance'],
  ['coin-cave', 'Island: coin cavern discovered', '海岛·藏金石窟', 'MoreTransformations'],
  ['shrine-path', 'Shrine: follow the letter', '神社·参道回信', 'MoreTransformations'],
  ['ghost-ship', 'Ghost ship: lower hold', '鬼船·底舱脱逃', 'MoreTransformations'],
  ['ghost-ship-supplies', 'Ghost ship: an unfinished float', '鬼船·还缺一份浮具材料', 'MoreTransformations'],
  ['eclipse', 'Observe the next eclipse', '观测下一次日蚀', 'CelestialAnomalies'],
  ['meteor', 'Observe the next meteor shower', '观测下一次流星雨', 'CelestialAnomalies']
];

export default function Debug(core: typeof maplebirch): void {
  core.tool.defineS('deadwood-reblooms-debug-journal', (sample?: string) => {
    if (!V.debug) return;
    const { State, Wikifier } = core.SugarCube;
    // 预览通过 NPCName 读取人物，跳过会刷新真实衣着的侧栏派生属性。
    const variables = { ...V, maplebirch: { ...V.maplebirch, npc: {} } };
    const preview = core.host.sugarcube.save({ state: { history: [{ title: State.passage, variables }] } });
    const temporary = State.temporary;
    const previous = { ...temporary };
    let journal: DocumentFragment;
    try {
      for (const key of Object.keys(temporary)) delete temporary[key];
      const view = sample === 'followup' || sample === 'preparation' ? sample : 'ongoing';
      journal = preview.use(variables, () => Wikifier.wikifyEval(`<<deadwood-reblooms-debug-journal-state "${view}">><<journal>>`));
    } finally {
      // 恢复原段落的临时变量，保留关闭预览后的点击上下文。
      for (const key of Object.keys(temporary)) delete temporary[key];
      Object.assign(temporary, previous);
    }
    for (const entry of journal.querySelectorAll('details')) entry.open = true;
    for (const action of journal.querySelectorAll<HTMLElement>('a, button, input, select, textarea, [onclick]')) action.inert = true;
    return journal;
  });

  core.tool.inject({
    widgetPassage: {
      'Widgets Debug': [
        { srcmatch: /<li><input id="debugEventsButton"[^\n]*<\/li>/, applyafter: '\n<<deadwood-reblooms-debug-tab>>', expected: 1 },
        { src: '<<if $debugMenu[1] is "debugMain">>', applybefore: '<<deadwood-reblooms-debug-panel>>\n', expected: 1 }
      ]
    }
  });

  core.tool.onInit(() => {
    const menu = setup.debugMenu;
    const toggle = window.toggleClassDebug;
    if (!menu?.eventList || typeof toggle !== 'function') return;

    const links: { entry: DebugEvent; name: [string, string] }[] = [];
    const add = (english: string, chinese: string, widget: string) => links.push({ entry: { link: ['', ''], widgets: [widget] }, name: [english, chinese] });
    for (const [view, english, chinese] of views) add(english, chinese, `<<deadwood-reblooms-debug-overlay "${view}">>`);
    for (const [id, english, chinese, ...modules] of samples) {
      if (modules.every(module => core.get(module))) add(english, chinese, `<<deadwood-reblooms-debug-sample "${id}">>`);
    }
    for (const module of Object.keys(destinations) as (keyof typeof destinations)[]) {
      if (!core.get(module)) continue;
      for (const [passage, english, chinese, vanilla] of destinations[module]) {
        const target = vanilla ? passage : `${title[0]} ${passage}`;
        if (!core.SugarCube.Story.has(target)) continue;
        add(english, chinese, `<<deadwood-reblooms-debug-travel "${module}" "${target}">>`);
      }
    }
    menu.eventList.Deadwood = links.map(link => link.entry);

    // 原版通过同一函数切换页签和更新筛选。让枯木的筛选只作用于本页。
    window.toggleClassDebug = (selected, mode) => {
      toggle.call(window, selected, mode);
      $(() => {
        const panel = document.getElementById(tab);
        if (!panel) return;
        const active = V.debugMenu[1] === tab;
        document.getElementById(`${tab}Button`)?.classList.toggle('bg-color-debug-selected', active);
        panel.classList.toggle('hidden', !active);
        if (!active) return;
        for (const sibling of panel.parentElement!.querySelectorAll('.overlayItem')) if (sibling !== panel) sibling.classList.add('hidden');
        const needle = String(V.debugMenu[2] ?? '').toLowerCase();
        const favourites = new Set(V.debug_favourite?.map(item => item.widgets?.[0]));
        links.forEach(({ entry }, index) => {
          const row = document.getElementById(`Deadwood-${index}`);
          if (!row) return;
          row.style.display = entry.link[0].toLowerCase().includes(needle) ? '' : 'none';
          row.querySelector('.heart')?.classList.toggle('liked', favourites.has(entry.widgets[0]));
        });
      });
    };

    const translate = () => {
      for (const { entry, name } of links) {
        entry.link[0] = lanSwitch(...name);
        const favourite = V.debug_favourite?.find(item => item.widgets?.[0] === entry.widgets[0]);
        if (favourite) favourite.link[0] = entry.link[0];
      }
      delete menu.cacheDebugDiv.debugOverlay;
      if (V.debug && document.getElementById('searchEvents')) {
        core.SugarCube.Wikifier.wikifyEval('<<replace "#debugOverlay">><<debugContents>><</replace>>');
      }
    };

    translate();
    core.on(':language', translate);
  });
}
