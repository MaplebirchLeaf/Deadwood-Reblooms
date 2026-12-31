import Animal from '../Animal';
import Wings from '../Wings';

export default class Appearance {
  public static apply(core: typeof maplebirch, update: number[], message: Parameters<typeof core.char.transformation.add>[2]['message']): void {
    const eyes = 1;
    const fangs = 2;
    core.char.transformation.add('vampire', 'curse', {
      icon: 'vampire.png',
      translations: { vampire: { EN: 'Vampire', CN: '血族' } },
      level: update.length,
      build: update[update.length - 1],
      update,
      message,
      traits: [
        { name: 'sharpEyes', tfRequired: eyes },
        { name: 'fangs', tfRequired: fangs }
      ],
      decay: false,
      suppress: false,
      parts: [
        { name: 'left_eye', tfRequired: eyes, label: () => lanSwitch('Left eye', '左眼') },
        { name: 'right_eye', tfRequired: eyes, label: () => lanSwitch('Right eye', '右眼') },
        { name: 'fangs', tfRequired: fangs, label: () => lanSwitch('Fangs', '獠牙') },
        { name: 'wings', tfRequired: 4, label: () => lanSwitch('Wings', '羽翼') }
      ],
      chimeras: Wings.choices('vampire'),
      pre: Appearance.eyes,
      layers: {
        vampire_wings: {
          showfn: options => !!options.vampire_wings,
          animation: 'idle',
          srcfn: options => `img/transformations/vampire/wings-${Appearance.pose(options)}/${options.vampire_wings}.png`,
          masksrcfn: Animal.mask,
          zfn: options => (Appearance.pose(options) !== 'idle' ? core.char.ZIndices.tailPenisCover : V.wingslayer === 'back' ? core.char.ZIndices.head_back : core.char.ZIndices.backhair)
        },
        vampire_fangs: {
          srcfn: options => `img/transformations/vampire/fangs/${options.mouth}.png`,
          showfn: options => options.show_face && (options.mouth === 'smile' || options.mouth === 'cry') && Appearance.fangs(options),
          zfn: () => core.char.ZIndices.mouth + 0.1
        }
      },
      combat: {
        pre: Appearance.eyes,
        layers: {
          vampireWings: {
            showfn: options => options.showPlayer && !!options.vampire_wings,
            srcfn: options => `${options.src}body/transformations/vampire/wings/${options.position === 'missionary' ? 'back' : 'front'}-${options.vampire_wings}.png`,
            animationfn: options => options.animKey,
            zfn: options => (options.position === 'missionary' ? 40 : 80)
          },
          vampireFangs: {
            showfn: options => options.showPlayer && options.showFace && options.mouth.open && !options.mouth.inOral && Appearance.fangs(options),
            srcfn: options => `${options.src}body/transformations/vampire/fangs/front-open.png`,
            animationfn: options => options.animKey,
            z: 71.1
          }
        }
      }
    });
  }

  private static fangs(options: CanvasModelOptionsData): boolean {
    return !options.hide_all && options.show_tf !== false && !V.possessed && isTransformationPartEnabled('vampire', 'fangs');
  }

  private static eyes(options: CanvasModelOptionsData): void {
    if (options.hide_all || options.show_tf === false || V.possessed || !options.filters) return;
    for (const side of ['left', 'right'] as const) {
      if (!isTransformationPartEnabled('vampire', side + '_eye') || V.makeup.eyelenses[side]) continue;
      const slot = side + (options.transformations ? 'Eye' : '_eye');
      options.filters[slot] = { ...setup.colours.sprite_prefilters.eyes, blendMode: 'hard-light', blend: '#bc2041' };
    }
  }

  private static pose(options: CanvasModelOptionsData): string {
    if (options.demon_wings_state !== 'idle') return options.demon_wings_state;
    if (options.bird_wing_right === 'cover' || (options.arm_left === 'cover' && !V.dontHide && T.exposedUpper >= 1)) {
      return V.transformationParts.traits.flaunting === 'default' ? 'flaunt' : 'cover';
    }
    return 'idle';
  }
}
