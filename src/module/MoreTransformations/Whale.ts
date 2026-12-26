import message from '@/assets/MoreTransformations/whale.yaml';
import Animal from './Animal';

export default class Whale extends Animal {
  private static readonly fins: LayerConfig = {
    showfn: options => options.show_tf && !options.hide_all && isTransformationPartEnabled('whale', 'fins'),
    masksrcfn: options => {
      if (options.worn.over_upper.setup.name === 'kaiju costume') return 'img/clothes/over-upper/kaiju/mask.png';
      if (!options.hideHeadAcc) return options.headMask;
    }
  };

  constructor() {
    super(
      'whale',
      message,
      () => V.worn.head.name !== 'pearl shell hair clip',
      {
        parts: [
          { name: 'fins', tfRequired: 4, label: () => lanSwitch('Fins', '鲸鳍') },
          { name: 'tail', tfRequired: 6, label: () => lanSwitch('Tail', '尾巴') }
        ],

        traits: [
          { name: 'deep_diver', tfRequired: 2 },
          { name: 'finned_limbs', tfRequired: 3 }
        ],

        layers: {
          whale_fins: {
            ...Whale.fins,
            src: 'img/transformations/whale/fins/default.png',
            zfn: options => (options.hideHeadAcc ? maplebirch.char.ZIndices.over_head : maplebirch.char.ZIndices.front_hair + 1)
          },
          whale_fins_portrait: {
            ...Whale.fins,
            src: 'img/transformations/whale/fins/default-portrait.png',
            zfn: options => (options.hideHeadAcc ? maplebirch.char.ZIndices.over_head : maplebirch.char.ZIndices.ears + 0.1)
          },
          whale_tail: {
            animation: 'idle',
            src: 'img/transformations/whale/tail-idle/default.png',
            showfn: options => options.show_tf && !options.hide_all && isTransformationPartEnabled('whale', 'tail'),
            masksrcfn: options => {
              if (options.worn.over_upper.setup.name === 'kaiju costume') return 'img/clothes/over-upper/kaiju/mask.png';
            },
            zfn: () => (V.taillayer === 'back' ? maplebirch.char.ZIndices.tail : maplebirch.char.ZIndices.back_lower)
          }
        },
        translations: { whale: { EN: 'Whale', CN: '鲸' } }
      },
      {
        layers: {
          whaleFinsFront: Whale.combat('fins', 'front'),
          whaleFinsBack: Whale.combat('fins', 'back'),
          whaleTailFront: Whale.combat('tail', 'front'),
          whaleTailBack: Whale.combat('tail', 'back')
        }
      }
    );
  }

  private static combat(part: 'fins' | 'tail', side: 'front' | 'back'): LayerConfig {
    return {
      srcfn: options => `${options.src}body/transformations/whale/${part}/${side}-${part === 'tail' ? 'default-default' : 'default'}.png`,
      showfn: options => !options.hide_all && options.show_tf !== false && isTransformationPartEnabled('whale', part),
      animationfn: options => options.animKey,
      z: part === 'fins' && side === 'front' ? 82 : 40
    };
  }

  public get finned(): boolean {
    return isTransformationPartEnabled('traits', 'finned_limbs');
  }

  public grow(action: 'rest' | 'swim' | 'dive', seconds = 0): void {
    if (V.statFreeze || V.replayScene || V.frozenValues || V.possessed || (action !== 'rest' && !V.maplebirch.transformation.whale.build)) return;
    const daily = V.MoreTransformations.whale;
    if (daily[action] >= 2) return;
    let gain = 1;
    if (action === 'dive') {
      daily.seconds += seconds;
      gain = Math.min(Math.floor(daily.seconds / 60), 2 - daily.dive);
      daily.seconds %= 60;
      if (!gain) return;
    }
    daily[action] += gain;
    maplebirch.char.transformation.wikifier('transform', 'whale', gain);
  }
}
