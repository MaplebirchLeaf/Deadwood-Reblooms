import fish from '@/assets/Countryside/fish.yaml';

const sluice = 'fishingDeadwoodSluice';

export default function Fishing(core: typeof maplebirch): void {
  const catalog = core.tool.patch.fishing;
  const species = core.yaml.load(fish) as typeof catalog.data;
  for (const [key, data] of Object.entries(species)) catalog.add(key, data);
  core.tool.addTo('CustomLinkZone', { widget: [1, 'deadwood-reblooms-farm-sluice-link'], passage: 'Farmland' });
  core.tool.onInit(() => {
    for (const [key, data] of Object.entries(species)) {
      if (setup.NPCTypeList_cn_name) setup.NPCTypeList_cn_name += '|' + key + ',' + data.foodstuff!.cn!.name;
      setup.props['caught_' + key] = { folder: 'fish', armPosition: 'clutch' };
    }
    const pool = setup.fishing.lootTables.fish;
    Object.defineProperty(pool.tench.locations, sluice, {
      enumerable: true,
      configurable: true,
      get: () => (Time.season === 'spring' || Time.season === 'summer' ? 0.9 : 0.45)
    });
    for (const [key, weight] of Object.entries({ baitfish: 0.65, bream: 0.4, rudd: 0.22, barbel: 0.38 })) {
      Object.assign(pool[key].locations, { [sluice]: weight });
    }
    const discover = window.debugDiscoverAllFishing;
    window.debugDiscoverAllFishing = () => {
      discover();
      V.fishing.locationsFound.pushUnique(sluice);
      for (const [key, fish] of Object.entries(pool)) {
        if (Object.hasOwn(fish.locations, sluice)) V.fishing.record[key].foundIn.pushUnique(sluice);
      }
    };

    // 已穿在钩上的饵已出库。换饵和自动补饵只能再取订单之外的食材。
    const { inventory } = core.get('Countryside')!;
    const change = window.fishingChangeBaitFromDropdown;
    window.fishingChangeBaitFromDropdown = bait => {
      if (bait === 'none' || inventory.available(bait) > 0) change(bait);
    };
    const loss = window.onBaitLoss;
    window.onBaitLoss = () => {
      const bait = V.fishing.currentBait;
      if (bait && V.fishing.autoRebait && !inventory.available(bait)) delete V.fishing.currentBait;
      loss();
    };
    const name = window.fishingLocationDisplayName;
    window.fishingLocationDisplayName = location => (location === sluice ? lanSwitch('Old Sluice', '旧闸口') : name(location));
  });

  core.tool.inject({
    widgetPassage: {
      'Fishing Bait Widgets': [
        {
          srcmatchgroup: /\$foodstuff\[(_food|\$fishing\.currentBait)\]\??\.amount(?!\s*\+=)/g,
          to: "maplebirch.get('Countryside').inventory.available($1)",
          expected: 11
        },
        {
          srcmatch: /<<if \$fishing\.currentBait and \$fishing\.currentBait isnot \$fishingSelectedBait>>[\s\S]*?(?=<<unset \$fishingSelectedBait>>)/,
          to: '<<run fishingChangeBaitFromDropdown($fishingSelectedBait)>>',
          expected: 1
        }
      ],
      'Widgets Journal': [
        { src: '<<set _fishKeys to Object.keys(setup.fishing.lootTables.fish)>>', applybefore: `<<run _fishingLocations.pushUnique('${sluice}')>>`, expected: 1 },
        { src: '<<elseif _location is "fishingMoor">>', applybefore: `<<elseif _location is '${sluice}'>><<icon 'farm-sluice.png'>>`, expected: 1 }
      ]
    }
  });

  core.tool.macro.wrap(
    'fishingMinigameStartText',
    function (next) {
      const fish = V.fishingHookedFish;
      const data = species[fish.type];
      if (!data?.minigame || core.services.translator.language !== 'CN') return next();
      const size = fish.size > data.minSize + (data.maxSize - data.minSize) * 0.8 ? '<span class="pink">硕大的</span>' : '';
      const bait = ({ baitfish: '饵鱼', bait_worm: '蚯蚓', bread: '面包' } as Record<string, string>)[V.fishing.currentBait] ?? '鱼饵';
      const bite = T.isPreferredBait ? '一口吞下了' + bait : V.fishing.currentBait ? '咬住了鱼饵' : '咬了钩';
      const dart = V.fishingMinigame.fishAction === 'idle' ? '随后便停在了原地' : data.minigame.behavior === 'thrasher' ? '在水里拼命扑腾' : '猛地往深水里游去';
      new core.SugarCube.Wikifier(this.output, `<<wearActiveFishingRodProp>>一条${size}${data.foodstuff!.cn!.name}${bite}，${dart}。<br><br><br>`);
    },
    ':storyinit'
  );
}
