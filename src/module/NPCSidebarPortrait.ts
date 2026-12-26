import type { Module } from '@scml-dol-maplebirch/types';
import Alex from './NPCSidebarPortrait/Named/Alex';
import Avery from './NPCSidebarPortrait/Named/Avery';
import Bailey from './NPCSidebarPortrait/Named/Bailey';
import Briar from './NPCSidebarPortrait/Named/Briar';
import Charlie from './NPCSidebarPortrait/Named/Charlie';
import Darryl from './NPCSidebarPortrait/Named/Darryl';
import Doren from './NPCSidebarPortrait/Named/Doren';
import Eden from './NPCSidebarPortrait/Named/Eden';
import Gwylan from './NPCSidebarPortrait/Named/Gwylan';
import Harper from './NPCSidebarPortrait/Named/Harper';
import IvoryWraith from './NPCSidebarPortrait/Named/IvoryWraith';
import Jordan from './NPCSidebarPortrait/Named/Jordan';
import Kylar from './NPCSidebarPortrait/Named/Kylar';
import Landry from './NPCSidebarPortrait/Named/Landry';
import Leighton from './NPCSidebarPortrait/Named/Leighton';
import Mason from './NPCSidebarPortrait/Named/Mason';
import Morgan from './NPCSidebarPortrait/Named/Morgan';
import Niki from './NPCSidebarPortrait/Named/Niki';
import Quinn from './NPCSidebarPortrait/Named/Quinn';
import Remy from './NPCSidebarPortrait/Named/Remy';
import River from './NPCSidebarPortrait/Named/River';
import Robin from './NPCSidebarPortrait/Named/Robin';
import Sam from './NPCSidebarPortrait/Named/Sam';
import Sirris from './NPCSidebarPortrait/Named/Sirris';
import Sydney from './NPCSidebarPortrait/Named/Sydney';
import Whitney from './NPCSidebarPortrait/Named/Whitney';
import Winter from './NPCSidebarPortrait/Named/Winter';
import Wren from './NPCSidebarPortrait/Named/Wren';
import Zephyr from './NPCSidebarPortrait/Named/Zephyr';
import Preview from './NPCSidebarPortrait/Preview';
import { register, type Portrait } from './NPCSidebarPortrait/Wardrobe';

const named: Record<string, Portrait> = {
  Alex,
  Avery,
  Bailey,
  Briar,
  Charlie,
  Darryl,
  Doren,
  Eden,
  Gwylan,
  Harper,
  'Ivory Wraith': IvoryWraith,
  Jordan,
  Kylar,
  Landry,
  Leighton,
  Mason,
  Morgan,
  Niki,
  Quinn,
  Remy,
  River,
  Robin,
  Sam,
  Sirris,
  Sydney,
  Whitney,
  Winter,
  Wren,
  Zephyr
};

export default class NPCSidebarPortrait implements Module {
  public constructor(private readonly core: typeof maplebirch) {}

  public async preview(): Promise<void> {
    if (V.debug) await Preview.open(named);
  }

  public preInit(): void {
    this.core.tool.inject({
      widgetPassage: {
        'Gwylan Widgets': [
          {
            src: '<<if $_linePool.length>>',
            applybefore: `<<if $worn.face.name is "demon mask">><<set $_linePool.push(lanSwitch('"Those red horns suit you, dear.', '“亲爱的，这对红角可真衬你。'))>><</if>>`,
            expected: 1
          }
        ]
      },
      locationPassage: {
        'Skyscraper Ruin': [{ src: '<<link [[', applybefore: '<<deadwood-reblooms-hound-mask>>', expected: 1 }],
        'Temple Jordan Peek': [{ src: '<<set $skulduggerydifficulty to 500>>', applybefore: '<<deadwood-reblooms-priest-robe>>', expected: 1 }],
        'Temple Jordan Sneak': [{ src: '<<if $skulduggerysuccess is 1>>', applyafter: "<<deadwood-reblooms-priest-robe 'stolen'>>", expected: 1 }]
      }
    });
    this.core.get('DeadwoodReblooms')!.debug.register('NPCSidebarPortrait', {
      title: ['NPC portraits', 'NPC 立绘'],
      tests: [['Preview outfits', '服饰预览', "<<run maplebirch.get('NPCSidebarPortrait').preview()>>"]]
    });
    this.core.on(':npcInit', name => {
      if (name === 'Black Wolf') {
        const wolf = C.npc[name];
        wolf.hair_side_type = wolf.hair_fringe_type = 'ruffled';
        wolf.hair_sides_length = 900;
        wolf.hair_fringe_length = 200;
        return;
      }
      if (name === 'Great Hawk') {
        const hawk = C.npc[name];
        hawk.hair_side_type = 'french bob';
        hawk.hair_fringe_type = 'sweep';
        hawk.hair_sides_length = 800;
        hawk.hair_fringe_length = 400;
        return;
      }
      const portrait = named[name];
      if (!portrait) return;
      portrait.style(C.npc[name]);
      if (portrait.tucked) V.maplebirch.npc[name.toLowerCase()].tucked = [...portrait.tucked];
      portrait.init?.();
    });
    this.core.once(':storyready', () => {
      const costume = window.getHalloweenCostume;
      window.getHalloweenCostume = () => {
        const outfit = costume();
        return outfit === 'none' && V.worn.face.name === 'demon mask' ? 'mixed' : outfit;
      };
      this.core.char.use('pre', ({ maplebirch: { nnpc, previous } }) => {
        // 原版宽帽檐越过常规裁切线，Fem Goose 同一帧的右半边另有头像。
        for (const actor of [nnpc, previous]) {
          if (actor?.name === 'Gwylan' && actor.clothes?.head.variable === 'witchsage') {
            actor.close_up_mask = 'img/clothes/head/witchsage/deadwood-reblooms-mask.png';
            for (const mask of [actor.head_mask, actor.upper_mask, actor.lower_mask, actor.legs_mask, actor.feet_mask]) mask[0] = actor.close_up_mask;
          }
        }
        if (V.possessed || this.core.passage.title.startsWith('Schism ')) {
          if (nnpc.name === 'Ivory Wraith') nnpc.show = false;
          if (previous?.name === 'Ivory Wraith') previous.show = false;
        }
        if (nnpc.name === 'Jordan' && this.core.passage.title === 'Temple Jordan Room') nnpc.show = false;
        if (nnpc.name === 'Eden' && this.core.passage.title === 'Nightmare Eden End' && Time.hour >= 7) nnpc.show = false;
      });
      // 框架只给内搭选了卷袖图，外层夹克要跟随同一只手的姿势。
      this.core.char.use('post', ({ maplebirch: { nnpc, previous } }, model) => {
        for (const actor of [nnpc, previous]) {
          if (actor?.clothes?.upper.variable !== 'blazer and hoodie' || actor.clothes.upper.altsleeve !== 'alt') continue;
          const prefix = actor === nnpc ? 'nnpc_upper_' : 'nnpc_previous_upper_';
          for (const arm of ['leftarm', 'rightarm']) {
            const { show, src } = model!.layers[prefix + arm];
            if (show && typeof src === 'string' && src.endsWith('-rolled.png')) model!.layers[prefix + arm + '_acc'].src = src.replace('-rolled.png', '-acc-rolled.png');
          }
        }
      });
      for (const [name, portrait] of Object.entries(named)) register(this.core, name, portrait);
      for (const name of ['Great Hawk', 'Black Wolf', 'Night Monster']) this.core.npc.Clothes.wardrobe.bySet(name, { naked: 'naked' });
    });
  }
}
