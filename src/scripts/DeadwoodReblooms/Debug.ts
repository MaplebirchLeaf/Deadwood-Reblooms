type DebugLink = { link: [string, string]; widgets: string[] };
type DebugMenu = { eventList: { Deadwood?: DebugLink[] }; cacheDebugDiv: { debugOverlay?: string } };
type Destination = readonly [passage: string, english: string, chinese: string];

const destinations = {
  Finance: [
    ['Financial Centre', 'Financial Centre', '金融中心'],
    ['Financial Centre Bank', 'Banking', '银行业务'],
    ['Financial Centre Securities', 'Securities', '证券交易'],
    ['Insurance Office', 'Insurance', '保险业务'],
    ['Property Office', 'Estate Agency', '房产业务']
  ],
  StreetLife: [
    ['Street Jobs', 'Landry’s Jobs', '兰德里委托'],
    ['Street Bounties', 'Bounty Board', '悬赏告示板'],
    ['Street Weapon Shop', 'Equipment Seller', '装备卖家']
  ],
  Transport: [
    ['Transport Motors', 'Harvest Motors', '丰收街车行'],
    ['Transport School', 'Driving School', '驾校'],
    ['Transport Taxi', 'Taxi Desk', '出租车柜台']
  ],
  LifeSimulation: [
    ['Life Simulation Gym', 'Gym', '健身房'],
    ['Body Growth Clinic', 'Body Clinic', '体型门诊']
  ],
  Countryside: [['Orchard', 'Orchard', '果园']],
  Romance: [['Robin Shop', 'Cliff Street Drinks Shop', '峭壁街饮品店']],
  MoreTransformations: [
    ['Coldmoon Harbour', 'Coldmoon Harbour', '寒月港湾'],
    ['Raven Shrine', 'Darkfeather Shrine', '黯羽神社']
  ]
} satisfies Record<string, readonly Destination[]>;

const title = ['Deadwood Reblooms', '枯木逢春'] as const;
const tab = 'debugDeadwood';
const checks = [
  ['journal', 'Expand the journal', '展开当前日志'],
  ['journal-index', 'Inspect mod journal entries', '查看模组日志条目'],
  ['products', 'Show journal products', '查看日志产品'],
  ['statistics', 'Show mod statistics', '查看模组统计']
] as const;

export default function Debug(core: typeof maplebirch): void {
  core.tool.inject({
    widgetPassage: {
      'Widgets Debug': [
        { srcmatch: /<li><input id="debugEventsButton"[^\n]*<\/li>/, applyafter: '\n<<deadwood-reblooms-debug-tab>>', expected: 1 },
        { src: '<<if $debugMenu[1] is "debugMain">>', applybefore: '<<deadwood-reblooms-debug-panel>>\n', expected: 1 }
      ]
    }
  });

  core.tool.onInit(() => {
    const menu = setup.debugMenu as DebugMenu | undefined;
    const debug = window as Window & { toggleClassDebug?: (selected: string, mode: string) => void };
    const toggle = debug.toggleClassDebug;
    if (!menu?.eventList || typeof toggle !== 'function') return;

    const links: { entry: DebugLink; name: readonly [string, string] }[] = checks.map(([view, english, chinese]) => ({
      entry: { link: ['', ''], widgets: [`<<deadwood-reblooms-debug-overlay "${view}">>`] },
      name: [english, chinese]
    }));
    for (const module of Object.keys(destinations) as (keyof typeof destinations)[]) {
      if (!core.get(module)) continue;
      for (const [passage, english, chinese] of destinations[module]) {
        const target = `${title[0]} ${passage}`;
        if (!core.SugarCube.Story.has(target)) continue;
        links.push({ entry: { link: ['', ''], widgets: [`<<deadwood-reblooms-debug-travel "${module}" "${target}">>`] }, name: [english, chinese] });
      }
    }
    menu.eventList.Deadwood = links.map(link => link.entry);

    // 原版通过同一函数切换页签和更新筛选。让枯木的筛选只作用于本页。
    debug.toggleClassDebug = (selected, mode) => {
      toggle.call(debug, selected, mode);
      $(() => {
        const panel = document.getElementById(tab);
        if (!panel) return;
        const active = V.debugMenu[1] === tab;
        document.getElementById(`${tab}Button`)?.classList.toggle('bg-color-debug-selected', active);
        panel.classList.toggle('hidden', !active);
        if (!active) return;
        for (const sibling of panel.parentElement!.querySelectorAll('.overlayItem')) if (sibling !== panel) sibling.classList.add('hidden');
        const needle = String(V.debugMenu[2] ?? '').toLowerCase();
        const favourites = new Set((V.debug_favourite as DebugLink[] | undefined)?.map(item => item.widgets?.[0]));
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
        const favourite = (V.debug_favourite as DebugLink[] | undefined)?.find(item => item.widgets?.[0] === entry.widgets[0]);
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
