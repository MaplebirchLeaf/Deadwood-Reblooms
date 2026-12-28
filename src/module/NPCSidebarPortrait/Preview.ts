import Debug from '../DeadwoodReblooms/Debug';
import { looks, type Look } from './Looks';
import { base, dress, type Clothes, type Portrait } from './Wardrobe';

export default class Preview {
  public static async open(named: Record<string, Portrait>): Promise<void> {
    const panel = Debug.preview('deadwood-reblooms-outfits', '36rem');
    if (!panel) return;
    const person = panel.find('[data-person]');
    const outfit = panel.find('[data-outfit]');
    const today = panel.find('[data-today]');
    const model = await Preview.model();
    const avatars = maplebirch.get('MoreLoveInterestsAndNPCAvatars')?.avatars;
    let day = Time.days;
    let choices: Look[];
    const draw = () => {
      const name = String(person.val());
      const look = choices[Number(outfit.val())];
      today.find('[data-offset]').text(day === Time.days ? '' : ' +' + (day - Time.days));
      for (const gender of ['m', 'f'] as const) {
        const clothes = Preview.outfit(name, named[name], gender, look, day);
        const col = panel.find(`[data-gender="${gender}"]`);
        const avatar = avatars?.avatar(name, { ...C.npc[name], pronoun: gender });
        col
          .find('[data-avatar]')
          .empty()
          .append(avatar ?? '');
        col
          .find('[data-portrait]')
          .empty()
          .append(Preview.render(model, name, named[name], gender, clothes));
        Preview.list(col, clothes);
      }
    };
    const select = () => {
      const [, ...sets] = looks[String(person.val())];
      choices = sets;
      outfit.empty();
      sets.forEach(([en, cn], i) => outfit.append(new Option(lanSwitch(en, cn), String(i))));
      draw();
    };
    for (const [name, [cn]] of Object.entries(looks)) if (named[name] || maplebirch.npc.data.has(name)) person.append(new Option(lanSwitch(name, cn), name));
    person.on('change', select);
    outfit.on('change', draw);
    today.on('click', () => {
      day = Time.days;
      draw();
    });
    panel.find('[data-next]').on('click', () => {
      day++;
      draw();
    });
    select();
  }

  private static outfit(name: string, portrait: Portrait | undefined, gender: string, [, , male, female, extra]: Look, day: number): Clothes {
    const { wardrobe } = maplebirch.npc.Clothes;
    const key = typeof male === 'function' ? male(name, gender, day) : 'deadwood-reblooms:' + (gender === 'f' && female ? female : male);
    const clothes = wardrobe.get('naked')!;
    base(wardrobe, clothes, portrait?.outfits ?? {}, key, gender);
    wardrobe.put(clothes, key);
    if (extra) wardrobe.put(clothes, 'deadwood-reblooms:' + extra);
    if (portrait) dress(maplebirch, name, portrait, clothes, key, day, gender);
    return clothes;
  }

  private static list(col: JQuery, clothes: Clothes): void {
    col.find('[data-slot]').each((_, row) => {
      const slot = row.dataset.slot as keyof Clothes;
      const part = clothes[slot]!;
      row.hidden = part.name === 'naked';
      if (row.hidden) return;
      const item = setup.clothes[slot][clothesIndex(slot, part)];
      row.querySelector('span')!.textContent = lanSwitch(item.name_cap, item.cn_name_cap || item.name_cap) || part.name!;
      const colour = [part.colour, part.accessory_colour]
        .filter((value, index, all) => value && all.indexOf(value) === index)
        .map(value => setup.colours.clothes_map[value!]?.name ?? value)
        .join(' / ');
      row.querySelector('small')!.textContent = colour ? ' · ' + colour : '';
    });
  }

  // 只编译独立模型的 NPC 图层，不切换当前场景、侧栏角色或存档选项。
  private static async model(): Promise<CanvasModel> {
    // 原版单帧保留外翘的发梢，Fem Goose 的同一帧还要裁去右侧头像。
    const head = new Image();
    const src = await maplebirch.host.modLoader.resources.load('img/body/base-head.png');
    if (src) {
      head.src = src;
      await head.decode();
    }
    const portraitMask = maplebirch.char.mask(head.naturalHeight === 128 ? 40 : 10);
    const model: CanvasModel = Renderer.locateModel('main');
    model.layerList = model.layerList.filter(layer => layer.name!.startsWith('nnpc_') && !layer.name!.startsWith('nnpc_previous'));
    model.preprocess = options => {
      maplebirch.char.process('pre', options, model);
      const npc = options.maplebirch.nnpc;
      npc.show = true;
      Object.assign(npc, maplebirch.npc.Sidebar.appearance.offsets);
      if (npc.clothes.head.variable === 'witchsage') {
        npc.dyfn = 0;
        return;
      }
      npc.close_up_mask = portraitMask;
      for (const mask of [npc.head_mask, npc.upper_mask, npc.lower_mask, npc.legs_mask, npc.feet_mask]) mask[0] = npc.close_up_mask;
    };
    return model;
  }

  private static render(model: CanvasModel, name: string, portrait: Portrait | undefined, gender: 'm' | 'f', outfit: Clothes): HTMLCanvasElement {
    const { appearance } = maplebirch.npc.Sidebar;
    const npc = Object.assign({}, C.npc[name], { gender, pronoun: gender });
    portrait?.style(npc, outfit.upper?.variable);
    const actor = {
      ...appearance.defaults,
      name,
      model: true,
      show: true,
      named: true,
      type: 'human',
      outfit,
      skin_type: name === 'Ivory Wraith' && outfit.upper?.variable !== 'monk' ? 'wraith' : (npc.skinTone ?? '') + (npc.skinShade ?? 'light'),
      skin_tone: npc.skincolour ?? 0,
      freckles: npc.faceFreckles,
      bodydata: { ...appearance.resolve(npc, appearance.seed(npc, undefined, name)), breastsize: gender === 'm' ? 0 : 3 }
    };
    const options = { ...model.defaultOptions(), filters: {}, maplebirch: { pending: [actor] } };
    model.reset();
    // 框架从人物记录读取束衣方式。未出场时仅在同步编译期间套用初始值。
    const data = V.maplebirch.npc[name.toLowerCase()];
    const tucked = data.tucked;
    const preset = npc.init === 0 && portrait?.tucked;
    let layers;
    try {
      if (preset) data.tucked = [...preset];
      layers = model.compile(options);
    } finally {
      if (preset) data.tucked = tucked;
    }
    const visible = layers.filter(layer => layer.show).map(layer => ({ ...layer, frames: [0] }));
    const source = model.createCanvas(false);
    const canvas = document.createElement('canvas');
    const wide = outfit.head?.variable === 'witchsage';
    canvas.width = wide ? 128 : 102;
    canvas.height = 188;
    Renderer.composeLayers(source, visible, 1, {
      renderingDone: () => canvas.getContext('2d')!.drawImage(source.canvas, wide ? 0 : -17, 0)
    });
    return canvas;
  }
}
