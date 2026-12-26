import message from '@/assets/MoreTransformations/horse.yaml';
import Animal from './Animal';

export default class Horse extends Animal {
  private static get fused(): boolean {
    if (!isTransformationPartEnabled('horse', 'tail') || !isTransformationPartEnabled('demon', 'tail') || !isChimeraEnabled('demonhorse', 'tail')) return false;
    return !['cat', 'cow', 'wolf', 'fox'].some(type => isTransformationPartEnabled(type, 'tail') && isChimeraEnabled('demon' + type, 'tail'));
  }

  constructor() {
    super('horse', message, () => V.worn.head.name !== 'mane ribbon' && V.worn.neck.name !== 'golden carrot pendant', {
      // 胡萝卜位于图标右下方，覆盖原色，毛发沿用原版红底发色滤镜。
      icon: `<span style="display:inline-grid" @class="'hair-'+$haircolour"><span style="grid-area:1/1" class="colour-hair"><<iconUi 'horse.png'>></span><span style="grid-area:1/1;clip-path:polygon(31.25% 46.875%,100% 46.875%,100% 100%,25% 100%,25% 84.375%,31.25% 78.125%)"><<iconUi 'horse.png'>></span></span>`,
      parts: [
        { name: 'ears', tfRequired: 4, label: () => lanSwitch('Ears', '耳朵') },
        { name: 'tail', tfRequired: 6, label: () => lanSwitch('Tail', '尾巴') }
      ],

      traits: [
        { name: 'hooves', tfRequired: 2 },
        { name: 'sweatblood', tfRequired: 3 }
      ],

      chimeras: [{ name: 'demonhorse', part: 'tail', sources: ['horse', 'demon'], label: () => lanSwitch('Demon horse tail:', '恶魔马尾：') }],

      pre: options => {
        // 原版已占用的混合尾优先。只改当前帧，保留镜子里的选择。
        options.horse_demon_tail = Horse.fused && options.demon_tail_type === V.transformationParts.demon.tail;
        if (options.horse_demon_tail) options.demon_tail_type = 'hidden';
        options.horse_hat = !options.hideHeadAcc && options.worn.head.setup.name === 'sage witch hat' && isTransformationPartEnabled('horse', 'ears');
        if (options.horse_hat) options.hideHeadAcc = true;
      },

      post: options => {
        if (options.horse_demon_tail) options.demon_tail_type = V.transformationParts.demon.tail;
        if (options.horse_hat) options.hideHeadAcc = false;
      },

      layers: {
        horse_ears: {
          src: 'img/transformations/horse/ears/default.png',
          showfn: options => options.show_tf && !options.hide_all && isTransformationPartEnabled('horse', 'ears'),
          filters: ['hair'],
          masksrcfn: Animal.headMask,
          zfn: options => {
            const z = maplebirch.char.ZIndices;
            if (options.hideHeadAcc) return z.over_head;
            return options.tf_ears_layer === 'front' ? z.front_hair + 1 : z.basehead;
          }
        },
        horse_tail: {
          animation: 'idle',
          srcfn: options => (options.horse_demon_tail ? `img/transformations/horse/tail-${options.demon_tail_state}/default-demon.png` : 'img/transformations/horse/tail-idle/default.png'),
          filters: ['hair'],
          showfn: options => options.show_tf && !options.hide_all && isTransformationPartEnabled('horse', 'tail'),
          masksrcfn: Animal.mask,
          zfn: options => {
            const z = maplebirch.char.ZIndices;
            if (options.horse_demon_tail && options.demon_tail_state !== 'idle') return z.tailPenisCover;
            return V.taillayer === 'back' ? z.tail : z.back_lower;
          }
        }
      },
      translations: { horse: { EN: 'Horse', CN: '马' } },
      combat: {
        pre: options => {
          const tail = options.transformations?.demon?.tail;
          options.horse_demon_tail = Horse.fused && tail?.show && !['cat', 'cow'].includes(tail.style);
          if (options.horse_demon_tail) tail.show = false;
        },
        layers: {
          horseEarsFront: Horse.combat('ears', 'front'),
          horseEarsBack: Horse.combat('ears', 'back'),
          horseTailFront: Horse.combat('tail', 'front'),
          horseTailBack: Horse.combat('tail', 'back')
        }
      }
    });
  }

  public get groom(): boolean {
    return (V.passage === 'Livestock Field Horse' || V.passage === 'Livestock Barn Horse') && V.livestock.horse.reputation >= 2 && V.maplebirch.transformation.horse.build > 0;
  }

  public grow(amount: number): void {
    if (!this.enabled) return;
    maplebirch.char.transformation.wikifier('transform', 'horse', amount);
  }

  private static combat(part: 'ears' | 'tail', side: 'front' | 'back'): LayerConfig {
    return {
      srcfn: options => `${options.src}body/transformations/horse/${part}/${side}-${part === 'tail' && options.horse_demon_tail ? 'default-demon' : 'default'}.png`,
      showfn: options => !options.hide_all && options.show_tf !== false && isTransformationPartEnabled('horse', part),
      animationfn: options => options.animKey,
      filters: ['hair'],
      zfn: options => {
        if (part === 'tail') return 40;
        if (options.clothes.head?.name === 'witchsage') return 84;
        return side === 'front' ? 82 : 40;
      }
    };
  }
}
