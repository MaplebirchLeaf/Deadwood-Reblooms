import Phone from './StreetLife/Phone';
import Detective from './StreetLife/Detective';
import SmugglerPub from './StreetLife/SmugglerPub';
import Weapons from './StreetLife/Weapons';

export default function StreetLife(maplebirch: typeof window.maplebirch): void {
  const weaponTrait = () => {
    // 原版 clothingtrait 使用装备类型查找说明和同名图标。
    setup.shopDetails.weapon = {
      name: maplebirch.t('deadwood-reblooms:clothing-type:weapon:name'),
      desc: maplebirch.t('deadwood-reblooms:clothing-type:weapon:description'),
      details: maplebirch.t('deadwood-reblooms:clothing-type:weapon:details')
    };
  };
  maplebirch.tool.onInit(weaponTrait);
  maplebirch.on(':language', weaponTrait);
  const wearsHood = (options: CanvasModelOptionsData) => {
    const face = options.worn.face;
    return options.show_clothes && face.alpha > 0 && (face.setup.variable === 'street_balaclava' || face.setup.variable === 'street_three_hole_mask');
  };
  maplebirch.char.use('pre', options => {
    if (wearsHood(options)) options.show_hair = false;
  });
  // 面罩盖住头脸，塞进领口的布边由角色实际穿着的上衣遮挡。
  maplebirch.char.use({
    'deadwood-reblooms-mask-neck': {
      animation: 'idle',
      showfn: wearsHood,
      srcfn: options => `img/clothes/face/${options.worn.face.setup.variable}/neck.png`,
      zfn: () => maplebirch.char.ZIndices.under_upper - 1,
      alphafn: options => options.worn.face.alpha,
      filters: ['worn_face']
    }
  });
  if (!maplebirch.get('StreetLife')) return;
  Phone(maplebirch);
  maplebirch.tool.onInit(() => {
    const mask = setup.clothes.face.find((item: { variable: string }) => item.variable === 'gasmask');
    if (mask && !mask.shop.includes('deadwoodStreet')) mask.shop.push('deadwoodStreet');
  });
  maplebirch.tool.inject({
    locationPassage: {
      "Head's Office": [
        {
          // 对话只加在已获准面见礼顿的两个普通分支。
          srcmatch: /<<if \$headdrive is 1 and \$headnodetention isnot 1/g,
          applybefore: '<<deadwood-reblooms-street-leighton-link>>\n\t\t\t',
          expected: 2
        }
      ],
      'Shopping Centre Sneak': [
        {
          src: '<<crimeUp 20 "trespassing">><</link>><<crime "trespassing">>',
          to: '<<crimeUp 20 "trespassing">><<if !$replayScene and !$nextPassageCheck and $skulduggery lt 200>><<skulduggeryuseinline 200>><</if>><</link>><<crime "trespassing">><<if $skulduggery lt 200>><<gskulduggery>><</if>>',
          expected: 1
        }
      ],
      'Bird Tower Search': [
        {
          srcmatch: /(^[ \t]*<<if \$bird\.clean lte 5>>[ \t]*\r?\n[ \t]*)([^\r\n]+<<stress 6>>[ \t]*<<gstress>>)/m,
          to: '$1<<if $worn.face?.variable is "gasmask" and $worn.face.integrity gt 0>><<deadwood-reblooms-street-mask-dust>><<else>>$2<</if>>',
          expected: 1
        }
      ]
    }
  });
  maplebirch.tool.patch.traits.add(
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:street:trait:bounty_hunter:name'),
      colour: 'green',
      has: () => maplebirch.get('StreetLife')?.bounties.bountyHunter === true,
      text: () => maplebirch.t('deadwood-reblooms:street:trait:bounty_hunter:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:street:trait:seasoned_driver:name'),
      colour: 'green',
      has: () => maplebirch.get('StreetLife')?.races.seasonedDriver === true,
      text: () => maplebirch.t('deadwood-reblooms:street:trait:seasoned_driver:text')
    },
    {
      title: 'Special Traits',
      name: () => maplebirch.t('deadwood-reblooms:street:trait:crew_leader:name'),
      colour: 'green',
      has: () => maplebirch.get('StreetLife')?.heist.crewLeader === true,
      text: () => maplebirch.t('deadwood-reblooms:street:trait:crew_leader:text')
    },
    {
      title: 'Special Traits',
      name: () => lanSwitch('Alleyway Instinct', '暗巷耳目'),
      colour: 'green',
      has: () => maplebirch.get('StreetLife')?.alleyInstinct === true,
      text: () =>
        lanSwitch(
          'Your eyes and ears catch blind spots and half-whispered warnings in alleys, pubs, and street corners before trouble closes in.',
          '你的眼耳习惯了捕捉窄巷、酒馆和街角里的视线盲区与压低了嗓音的风声，总能赶在麻烦贴身前先一步察觉。'
        )
    }
  );
  Detective(maplebirch);
  SmugglerPub(maplebirch);
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-street-detective-link', passage: 'Police Station' },
    { widget: 'deadwood-reblooms-missing-freight-link', passage: ['Docks', 'Police Station'] }
  );
  maplebirch.tool.addTo('ReputationModify', 'deadwood-reblooms-street-police-reputation');
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-street-bailey-link', passage: ["Bailey's Office", 'Flats'] });
  // 强制转场只收束本案敌人，原版逮捕、昏倒和救援仍先执行。
  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-heist-campaign-interrupted', {
    cond: () => {
      if (V.replayScene || V.statFreeze || V.frozenValues) return false;
      const heist = maplebirch.get('StreetLife')?.heist;
      const campaign = V.StreetLife?.heist?.campaign;
      return (
        !!heist &&
        !!campaign &&
        ((!!campaign.fight?.combat_started && !V.combat) ||
          (campaign.bank_step === 8 && heist.state.stage === 'settlement' && campaign.gold.bars > 0 && maplebirch.passage.title !== 'Deadwood Reblooms Street Heist') ||
          (maplebirch.passage.title === 'Police Cell' && (heist.inAction || [campaign.dock.stage, campaign.reception.stage].some(stage => stage > 0 && stage < 5))))
      );
    },
    action: () => {
      const heist = maplebirch.get('StreetLife')!.heist;
      const campaign = heist.state.campaign!;
      if (campaign.fight?.combat_started) {
        const fight = campaign.fight;
        if (fight.keys.some((key, index) => V.NPCList[index]?.per === key)) maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        for (const key of fight.keys) if (V.per_npc[key]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${key}'>>`);
        fight.combat_started = false;
        fight.result = 'lost';
      }
      // 撤离耗时中的逮捕会没收尚未藏妥的黄金，后来再次被捕不追溯已藏好的货。
      if (campaign.bank_step === 8 && heist.state.stage === 'settlement') {
        campaign.bank_step = 9;
        if (maplebirch.passage.title === 'Police Cell') {
          heist.state.outcome = 'arrested';
          heist.state.loot = 0;
          campaign.gold.bars = 0;
          campaign.gold.value = 0;
        }
      }
      if (maplebirch.passage.title !== 'Police Cell') return;
      for (const record of [campaign.dock, campaign.reception]) {
        if (record.stage > 0 && record.stage < 5) {
          record.stage = 5;
          record.result = 'failed';
          record.loot = 0;
        }
      }
      const bankFights = ['Deadwood Reblooms Street Bank Fight Result', 'Deadwood Reblooms Street Bank Regroup Result'];
      if (heist.state.outcome === 'arrested' && campaign.fight && bankFights.includes(campaign.fight.return_passage)) campaign.fight = null;
      if (heist.inAction) {
        heist.state.stage = 'settlement';
        heist.state.outcome = 'arrested';
        heist.state.loot = 0;
        campaign.gold.bars = 0;
        campaign.gold.value = 0;
        if (campaign.fight && bankFights.includes(campaign.fight.return_passage)) campaign.fight = null;
      }
    }
  });
  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-street-fight-interrupted', {
    cond: () => {
      if (V.replayScene || V.statFreeze || V.frozenValues) return false;
      const street = maplebirch.get('StreetLife');
      if (!street || !V.StreetLife?.bounties || !V.StreetLife.heist || !V.StreetLife.bailey) return false;
      const work = street.bounties;
      const heist = street.heist;
      return (
        (!!work.fight?.combatStarted && !V.combat) ||
        (maplebirch.passage.title === 'Police Cell' &&
          ((!!work.state.active && work.state.active.stage !== 'settlement') || (!heist.state.campaign && (heist.inAction || (heist.state.stage === 'settlement' && heist.state.loot > 0)))))
      );
    },
    action: () => {
      const street = maplebirch.get('StreetLife');
      if (!street || !V.StreetLife?.bounties || !V.StreetLife.heist || !V.StreetLife.bailey) return;
      const work = street.bounties;
      const heist = street.heist.state;
      // 原版逮捕或强制转场可能离开自有页面，在这里收束未结束的行动，保留原版判刑。
      if ((!heist.campaign && maplebirch.passage.title === 'Police Cell' && (street.heist.inAction || (heist.stage === 'settlement' && heist.loot > 0))) || (work.fightingHeist && !V.combat)) {
        const actor = heist.fight?.key ?? (heist.stage === 'challenge' ? 'deadwood_heist_guard' : undefined);
        if (actor && V.NPCList[0]?.per === actor) maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        if (actor && V.per_npc[actor]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${actor}'>>`);
        heist.fight = null;
        heist.loot = 0;
        heist.outcome = maplebirch.passage.title === 'Police Cell' ? 'arrested' : 'failed';
        heist.stage = 'settlement';
      }
      if (maplebirch.passage.title === 'Police Cell' && work.state.active && work.state.active.stage !== 'settlement') {
        const job = work.state.active;
        if (V.NPCList[0]?.per === job.key) maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        if (V.per_npc[job.key]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${job.key}'>>`);
        work.state.last = { id: job.id, outcome: 'interrupted', fee: 0 };
        work.state.active = null;
      }
      const fight = work.fight!;
      if (!fight) return;
      fight.combatStarted = false;
      if (work.fightingCargo) {
        if (V.NPCList[0]?.per === fight.key) maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        if (V.per_npc[fight.key]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${fight.key}'>>`);
        const bailey = street.bailey.state;
        bailey.fight = null;
        bailey.resolution = 'failed';
      } else if (work.fightingHunter) {
        if (V.NPCList[0]?.per === fight.key) maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>>');
        if (V.per_npc[fight.key]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC '${fight.key}'>>`);
        work.state.hunter = null;
      } else {
        work.state.active!.stage = 'failed';
        work.state.active!.vehicle = null;
      }
    }
  });
  maplebirch.dynamic.regStateEvent('append', 'deadwood-reblooms-street-bounty-hunter', {
    extra: { match: / Street$/ },
    // 原文及普通街道菜单已完成，才能拦路，强制事件没有当页 Bus 链接。
    cond: () => {
      const street = maplebirch.get('StreetLife');
      if (!street || !V.StreetLife?.bounties || !V.StreetLife.heist || !V.StreetLife.bailey) return false;
      const bounty = street.bounties;
      return (
        bounty.available &&
        Array.isArray(V.link_table) &&
        V.link_table.some(entry => entry.includes('|Bus]]')) &&
        (bounty.state.hunter ? bounty.state.hunter.stage === 'approach' && bounty.state.hunter.source === maplebirch.passage.title : bounty.state.hunter_day !== Math.floor(Time.days))
      );
    },
    action: () => maplebirch.get('StreetLife')?.bounties.checkHunter(),
    output: 'deadwood-reblooms-street-hunter-entry'
  });
  maplebirch.tool.addTo('Reputation', 'deadwood-reblooms-street-reputation');
  maplebirch.tool.addTo('WeaponBox', 'deadwood-reblooms-street-firearm-effectiveness');
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-street-shop-link', passage: 'Smuggler Pub' },
    { widget: 'deadwood-reblooms-street-mickey-link', passage: 'Pub Landry' },
    { widget: 'deadwood-reblooms-street-unload', match: / Street$/ }
  );
  maplebirch.tool.inject({
    locationPassage: {
      'Farm Road 1': [
        {
          // 普通公路菜单的进城选项前，避开昏倒、来车逼近与搭便车事件。
          src: '<<entertownicon>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'farmroad'>>\n\t<<deadwood-reblooms-street-race-link>>\n\t",
          expected: 1
        }
      ],
      'Smuggler Pub': [
        {
          // 原版正常菜单的下水道出口前，不插入 Zephyr 强制事件或 Wren 初遇。
          src: '<<sewericon>>',
          applybefore: "<<deadwood-reblooms-street-story-entry 'smuggler'>>\n<<deadwood-reblooms-street-heist-link>>\n<<deadwood-reblooms-heist-aftermath-entry>>\n",
          expected: 1
        }
      ],
      'Smuggler Pub Wren Approach': [{ src: '<<smuggler_pub_wren>>', applybefore: '<<include "Deadwood Reblooms Wren Gold Counters">>', expected: 1 }],
      'Smuggler Pub Wren Intro Drink': [{ src: '<<if (Time.weekDay is 1', applybefore: '<<include "Deadwood Reblooms Wren Gold Counters">>', expected: 1 }],
      'Ocean Breeze': [
        {
          // 普通咖啡馆菜单的离店选项前，避开 Sam 剧情及昏倒，营业状态由货物入口重验。
          src: '<<clifficon>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'cafe'>>\n",
          expected: 1
        }
      ],
      Docks: [
        {
          // 码头总览的原版衣物检查前，委托入口排除夜间封锁，不进入潜入事件。
          src: '<<storeon "docks" "check">>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'docks'>>\n<<deadwood-reblooms-heist-case-entry>>\n<<deadwood-reblooms-heist-aftermath-entry>>\n",
          expected: 1
        }
      ],
      'Mer Street': [{ src: '<<docksicon>>', applybefore: '<<deadwood-reblooms-missing-freight-link>>\n', expected: 1 }],
      Bedroom: [{ src: '<<deskText "noicon">>', applybefore: '<<deadwood-reblooms-heist-aftermath-entry>>\n', expected: 1 }],
      'Police Station': [{ src: '<<barbicon>>', applybefore: '<<deadwood-reblooms-heist-aftermath-entry>>\n', expected: 1 }],
      "Briar's Office": [{ src: '<<if isPubfameTaskAccepted("briar")>>', applybefore: '<<deadwood-reblooms-heist-aftermath-entry>>\n', expected: 1 }],
      'School Library': [
        {
          // 原版日常自习菜单内，强制争执与昏倒分支不走这里。
          src: '<<projectoptions>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'library'>>\n",
          expected: 1
        }
      ],
      'Town Hall': [{ src: '<<loitericon>>', applybefore: '<<deadwood-reblooms-heist-case-entry>>\n', expected: 1 }],
      'Town Hall Wait': [
        {
          // 已按原版排队二十分钟、轮到前台办理，保留随后出现的原版委托。
          src: '<<if $hookah_plot is 1>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'townhall'>>\n<<deadwood-reblooms-heist-aftermath-entry>>\n",
          expected: 1
        }
      ],
      'Tailor Shop': [
        {
          // 普通店员分支的修补选项前，继承裸露、压力、闭店与二十一点清场规则。
          src: '<<if $tailor_cost gte 1',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'tailor'>>\n",
          expected: 1
        }
      ],
      'Hospital Foyer': [
        {
          // 原版药房入口所在的普通菜单，继承压力、裸露与急救分支，不打断医院事件。
          src: '<<pillicon>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'hospital'>>\n<<deadwood-reblooms-heist-aftermath-entry>>\n\t\t",
          expected: 1
        }
      ],
      'Industrial Alleyways': [
        {
          // 原版普通探索分支的梯子选项前，不穿过街头遭遇或泳池聚会的强制入口。
          src: '<<laddericon>>',
          applybefore: "<<deadwood-reblooms-street-cargo-link 'alley'>>\n\t\t",
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Pub': [
        {
          // 与原版兰德里选项一同出现，独占的艾弗里与 Wren 介绍段不调用此 widget。
          src: '<<widget "landryoptions">>',
          applyafter: '\n\t<<deadwood-reblooms-street-landry-link>>',
          expected: 1
        }
      ],
      'Clothing Shop v2 Widgets': [
        {
          // 酒馆夜间仍营业，其他商店的闭店偷窃分支维持原样。
          src: '$shopName isnot "forest"',
          applyafter: ' and $shopName isnot "deadwoodStreet"',
          expected: 1
        },
        {
          // 与副手功能重复时只禁用手持和试拿，仍允许购买送入衣柜。
          src: '<<shopBuyItemStatus _wardrobeSlots>>',
          applyafter:
            '\n<<if $shopName is "deadwoodStreet" and _realSlot is "handheld" and !(maplebirch.get("Equipment")?.hands.prepare(_temp_choice, "handheld") ?? true)>><<set _wearingBlocked to true>><</if>>',
          expected: 1
        },
        {
          // 原版“买下并装备”在这里确认所穿物品，未买的试穿不会经过此处。
          src: '<<updateOwned _slot>>',
          applyafter: '\n<<if $shopName is "deadwoodStreet">><<deadwood-reblooms-street-shop-worn _slot setup.clothes[_slot][_choice_index]>><</if>>',
          expected: 1
        }
      ]
    }
  });
  Weapons(maplebirch);
}
