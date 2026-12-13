import Cheats from './DeadwoodReblooms/Cheats';
import Debug from './DeadwoodReblooms/Debug';
import Tips from './DeadwoodReblooms/Tips';
import Traits from './DeadwoodReblooms/Traits';
import Science from './DeadwoodReblooms/Science';
import Random from '../modules/DeadwoodReblooms/Random';
import Relationships from '../modules/DeadwoodReblooms/Relationships';
import antiquesData from '../assets/antiques.json';
import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function (maplebirch: MaplebirchCore) {
  'use strict';

  Cheats(maplebirch);
  Debug(maplebirch);
  Tips(maplebirch);
  Traits(maplebirch);
  Science(maplebirch);
  Relationships.init(maplebirch);
  maplebirch.get('DeadwoodReblooms')?.rent.init(maplebirch);

  const office = [maplebirch.get('LifeSimulation') && '<<deadwood-reblooms-life-simulation-school-office-options>>', maplebirch.get('Finance') && '<<deadwood-reblooms-school-donation-office>>']
    .filter(Boolean)
    .join('');
  if (office) {
    maplebirch.tool.inject({
      locationPassage: {
        "Head's Office": [{ srcmatch: /<br>(?=\s*<<getouticon>>[^\n]*\$daily\.school\.headInterrupted to 1>>)/, applybefore: office, expected: 1 }]
      }
    });
  }

  if (maplebirch.get('LifeSimulation') || maplebirch.get('Temple')) {
    // 格威岚的保护反噬按原版扣血，不消耗共生或神殿的主动攻击效果。
    maplebirch.tool.inject({
      widgetPassage: {
        'Widgets Combat Man-Combat': [
          { src: '<<arousal -1000>><<llarousal>><<defiance 5 _n>>', to: '<<arousal -1000>><<llarousal>><<defiance 5 _n "passive">>', expected: 1 },
          { src: '<<pain -8>><<llpain>><<defiance 5 _n>>', to: '<<pain -8>><<llpain>><<defiance 5 _n "passive">>', expected: 1 }
        ]
      }
    });
  }

  // 让额外选项跟随原版的普通交谈菜单，包括读档后的首次渲染。
  for (const [name, menu] of [
    ['robinbully', 'deadwood-reblooms-robin-menu'],
    ['sydneyOptionsTalk', 'deadwood-reblooms-sydney-menu']
  ]) {
    maplebirch.tool.wrap(
      name,
      function (next) {
        new maplebirch.SugarCube.Wikifier(this.output, `<<${menu}>>`);
        return next();
      },
      'storyinit'
    );
  }
  maplebirch.tool.wrap(
    'lakereturnjourney',
    function (next) {
      // 强制剧情走其它分支，其它湖畔段落也使用这个返回宏。
      if (maplebirch.passage.title !== 'Lake Shore') return next();
      const { Wikifier } = maplebirch.SugarCube;
      const life = maplebirch.get('LifeSimulation');
      if (life) new Wikifier(this.output, '<<deadwood-reblooms-history-project-lake-option>>');
      if (life || maplebirch.get('Transport')) {
        new Wikifier(this.output, '<<deadwood-reblooms-lakeside-path>>');
      } else if (maplebirch.get('Finance')) {
        new Wikifier(this.output, '<<deadwood-reblooms-property-street>>');
      }
      return next();
    },
    'storyinit'
  );

  maplebirch.tool.wrap(
    'rng',
    function (next) {
      if (this.args.at(-1) !== 'deadwood') return next();
      const [first, last] = this.args.slice(0, -1);
      V.rng = V.debug && typeof V.rngOverride === 'number' ? V.rngOverride : Random.current.roll(last === undefined ? 1 : first, last ?? first ?? 100);
    },
    'storyinit'
  );

  const antiques = () => {
    for (const [key, { module, translation, ...data }] of Object.entries(antiquesData)) {
      if (!maplebirch.get(module as 'LifeSimulation' | 'MoreTransformations')) continue;
      maplebirch.tool.patch.antiques.add(key, {
        ...data,
        hint: maplebirch.t(`${translation}:hint`),
        museum: maplebirch.t(`${translation}:museum`),
        journal: maplebirch.t(`${translation}:journal`),
        journalName: maplebirch.t(`${translation}:journalName`)
      });
    }
  };
  antiques();
  maplebirch.on(':language', antiques);

  maplebirch.once(':storyready', () => {
    // 原版 NPC 文本和模组人物会使用这些发色。只补渲染滤镜，不加入染发选项。
    const hair = setup.colours?.hair_map;
    if (!hair) return;
    for (const [key, blend] of Object.entries({ chestnut: '#8b4935', mousy: '#82796d', auburn: '#9b3d2e' })) {
      hair[key] ??= {
        variable: key,
        name: key,
        name_cap: key.charAt(0).toUpperCase() + key.slice(1),
        csstext: 'brown',
        natural: true,
        dye: false,
        canvasfilter: { blend, blendMode: 'hard-light', brightness: -0.3 }
      };
    }
  });

  maplebirch.tool.addTo('Options', 'deadwood-reblooms-options');
  maplebirch.tool.addTo('Statistics', 'deadwood-reblooms-statistics');
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-journal');
  maplebirch.tool.addTo('Cheats', 'deadwood-reblooms-mod-cheats');
  maplebirch.char.use(
    'post',
    options => {
      if (V.options.maplebirch.hideEarSlimeParasites !== true) return;
      if (options.breasts_parasite === 'parasite') options.breasts_parasite = '';
      if (options.penis_parasite?.startsWith('ear-slime-')) options.penis_parasite = '';
      if (options.clit_parasite === 'parasite') options.clit_parasite = '';
      options.ear_slime_panties = '';
    },
    'main'
  );
  maplebirch.tool.addTo(
    'HintMobile',
    () =>
      V.options.maplebirch.modhint === 'mobile' && V.options.sidebarStats !== 'disabled'
        ? "<input type='button' class='saveMenuButton DeadwoodRebloomsHintMobile' onclick='maplebirch.get(\"DeadwoodReblooms\").open()'>"
        : '',
    () => {
      if (!V.options.maplebirch.mobile_history || !maplebirch.SugarCube.Config.history.controls) return '';
      const backward = document.getElementById('history-backward') as HTMLButtonElement | null;
      if (!backward) return '';
      return `<button id="deadwood-reblooms-mobile-history" type="button" class="stat deadwood-reblooms-mobile-history"
        ${backward.disabled ? 'disabled aria-disabled="true"' : ''} onclick="document.getElementById('history-backward')?.click()"><span class="fa" aria-hidden="true">&#xe825;</span></button>`;
    }
  );
  maplebirch.tool.wrap(
    'mobileStatsColor',
    function (next) {
      const result = next();
      const [key] = this.args;
      if (V.options.maplebirch.mobile_status_bars && typeof key === 'string' && this.contextHas(context => context.name === 'mobileStats')) {
        const marker = document.createElement('template');
        marker.dataset.deadwoodRebloomsStat = key;
        this.output.append(marker);
      }
      return result;
    },
    'storyinit'
  );
  maplebirch.tool.addTo('MobileStats', () => {
    if (!V.options.maplebirch.mobile_status_bars) return '';
    queueMicrotask(() => {
      if (!V.options.maplebirch.mobile_status_bars) return;
      const mobile = document.getElementById('mobileStats');
      if (!mobile) return;
      for (const marker of mobile.querySelectorAll<HTMLTemplateElement>('template[data-deadwood-reblooms-stat]')) {
        const label = marker.nextElementSibling?.querySelector<HTMLElement>(':scope > mouse.tooltip-centertop');
        const key = marker.dataset.deadwoodRebloomsStat;
        if (label && key) label.dataset.deadwoodRebloomsStat = key;
        marker.remove();
      }
      for (const label of mobile.querySelectorAll<HTMLElement>('mouse[data-deadwood-reblooms-stat]')) {
        const stat = label.parentElement;
        if (!stat || stat.querySelector('.meter, .rightMeter')) continue;
        const statKey = label.dataset.deadwoodRebloomsStat;
        const name = statKey === 'fatigue' ? 'tiredness' : statKey;
        const source = document.getElementById(`${name}caption`)?.querySelector<HTMLElement>('.meter, .rightMeter');
        if (!source) continue;
        const meter = source.cloneNode(true) as HTMLElement;
        meter.className = 'meter deadwood-reblooms-mobile-status-bar';
        meter.removeAttribute('id');
        for (const child of meter.querySelectorAll('[id]')) child.removeAttribute('id');
        meter.setAttribute('role', 'meter');
        meter.setAttribute('aria-label', label.querySelector('span')?.textContent?.trim() ?? '');
        meter.setAttribute('aria-valuemin', '0');
        meter.setAttribute('aria-valuemax', '100');
        const width = Number.parseFloat(meter.querySelector<HTMLElement>('div')?.style.width ?? '0');
        meter.setAttribute('aria-valuenow', String(Number.isFinite(width) ? Math.clamp(width, 0, 100) : 0));
        stat.append(meter);
        stat.classList.add('deadwood-reblooms-mobile-status');
      }
    });
    return '';
  });
  maplebirch.tool.addTo('MenuBig', () =>
    V.options.maplebirch.modhint === 'desktop' ? "<<lanButton 'Deadwood Reblooms' 'upper'>><<run maplebirch.get(\"DeadwoodReblooms\").open()>><</lanButton>>" : ''
  );
  // 给原版衣柜加入搜索，并把身体涂写设置嵌入镜子界面。
  maplebirch.tool.inject({
    locationPassage: {
      // 从募捐、登记或悬赏现场返回时，原版大厅的临时 NPC 可能已经清理。
      'Town Hall Wait': [{ src: '<<effects>>', applyafter: '<<deadwood-reblooms-town-hall-visitors>>', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Journal': [
        {
          // 原版租金的两个提示共用各模块的免租结果，不要求同时启用人物与金融。
          srcmatchgroup: /(?<=<<if )isRentDue\(\) or isBaileyLookingForPlayer\(\)(?=>>)|(?<=<<elseif )isAveryPayingBailey\(\) isnot 2(?=>>)/g,
          to: '($&) and !(maplebirch.get("Romance") and $Romance?.robin?.bailey_defeated) and !maplebirch.get("Finance")?.orphanage.pcFree',
          expected: 2
        }
      ],
      // 原版市场只列出有交易资料的食材，跳过料理等不可交易物品。
      'Widgets Market': [
        {
          srcmatch: /<<set _foodstuffKeys to Object.keys\(\$foodstuff\)>>/g,
          to: '<<set _foodstuffKeys to Object.keys($foodstuff).filter(key => setup.foodstuff[key]?.shop)>>',
          expected: 2
        }
      ],
      'Widgets Wardrobe': [
        // 在主衣柜的类型列表初始化前插入双语搜索框，不依赖上一个 if 分支的结尾格式。
        {
          src: '<<set _outfitTypes to setup.clothingLayer.torso_inner>>',
          applybefore:
            '<<lanSwitch "Search: " "搜索：">><<textbox "$DeadwoodReblooms.wardrobe_search" $DeadwoodReblooms.wardrobe_search>><<lanButton "confirm" "capitalize" "style:height:36px;padding:0 12px;line-height:1;">><<run Dynamic.render()>><</lanButton>><br>\n\t\t',
          expected: 1
        },
        // 物品数据刚取出时立即过滤，避免匹配前一个 if 的结尾和后续 HTML。
        {
          src: '<<set _itemData to setup.clothes[_wardrobe_list][clothesIndex(_wardrobe_list,_item)]>>',
          applyafter: [
            '<<if $DeadwoodReblooms.wardrobe_search isnot "">>',
            '<<language>>',
            '<<option "CN">>',
            '<<if !_itemData.cn_name_cap.toLowerCase().includes($DeadwoodReblooms.wardrobe_search.toLowerCase())>><<continue>><</if>>',
            '<<option "EN">>',
            '<<if !_itemData.name_cap.toLowerCase().includes($DeadwoodReblooms.wardrobe_search.toLowerCase())>><<continue>><</if>>',
            '<</language>><</if>>'
          ].join(''),
          expected: 1
        }
      ],
      'Widgets Mirror': [
        // 在镜子设置的下一项控件前插入身体刻字组件，保持原版设置网格的 HTML 层级不变。
        {
          srcmatch: /<div class="settingsToggleItemWide">(?=(?:(?!<\/div>)[\s\S])*<<listbox "\$player\.bodyshape" autoselect>>)/,
          applybefore: '<<deadwood-reblooms-bodywriting>>\n\t\t',
          expected: 1
        }
      ]
    }
  });

  $(document).on('change', 'input[name="radiobutton--bodywritingcolor"]', function () {
    if (!maplebirch.services.modules.initPhase.preInitCompleted) return;
    if (T.bodywriting.color === 'custom') {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<replace "#DeadwoodRebloomsBodyWriting">><br><<lanSwitch "Custom Color" "自定义颜色">>: <<textbox "_bodywriting.custom" "#FFFFFF">><</replace>>');
      const colorInput = $('#textbox--bodywritingcustom') as any;
      if (typeof colorInput.spectrum === 'function') {
        colorInput.spectrum({
          theme: 'sp-dark',
          color: T.bodywriting.custom ?? '#FFFFFF',
          showInput: true,
          showInitial: true,
          chooseText: maplebirch.t('choose'),
          cancelText: maplebirch.t('cancel'),
          preferredFormat: 'hex',
          change: function (color: { toHexString: () => any }) {
            T.bodywriting.custom = color.toHexString();
          }
        });
      } else {
        colorInput.attr('type', 'color');
      }
    } else {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<replace "#DeadwoodRebloomsBodyWriting">><</replace>>');
    }
  });

  $(document).on('input', 'input[name="textbox--bodywritingcustom"]', function () {
    if (!maplebirch.services.modules.initPhase.preInitCompleted) return;
    let color = this.value;
    if (!color.startsWith('#')) color = '#' + color;
    const preview = document.getElementById('colorPreviewBox');
    if (preview && /^#[0-9A-F]{3,6}$/i.test(color)) preview.style.backgroundColor = color;
  });
}
