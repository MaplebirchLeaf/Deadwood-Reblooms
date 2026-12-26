import message from '@/assets/MoreTransformations/raven.yaml';
import Animal from './Animal';
import Appearance from './Raven/Appearance';

export interface RavenState {
  met: boolean;
  searched: number;
  fed: number;
  called: number;
  preened: number;
  origin: string;
  action: string;
  disparaged: number;
}

export default class Raven extends Animal {
  constructor() {
    super(
      'raven',
      message,
      () => V.worn.neck.name !== 'raven feather necklace',
      {
        parts: [
          { name: 'eyes', tfRequired: 2, label: () => lanSwitch('Eyes', '眼睛') },
          { name: 'plumage', tfRequired: 4, label: () => lanSwitch('Plumage', '覆羽') },
          { name: 'tail', tfRequired: 4, label: () => lanSwitch('Tail', '尾羽') },
          { name: 'wings', tfRequired: 6, label: () => lanSwitch('Wings', '羽翼') }
        ],

        traits: [
          { name: 'sharpEyes', tfRequired: 2 },
          { name: 'ravenFeathers', tfRequired: 4 }
        ],

        chimeras: Appearance.wings.map(({ type, id, label: [en, cn] }) => ({ name: id, part: 'wings', sources: ['raven', type], label: () => lanSwitch(en, cn) })),

        pre: Appearance.pre,
        post: Appearance.restore,

        layers: () =>
          Appearance.layers('main', {
            bird_eyes: 'eyes',
            bird_plumage: 'plumage',
            bird_tail: 'tail',
            bird_wings_right: 'wings',
            bird_wings_left: 'wings'
          }),

        translations: {
          raven: { EN: 'Raven', CN: '渡鸦' }
        }
      },
      {
        pre: Appearance.pre,
        layers: () =>
          Appearance.layers('combatMainPc', {
            birdEyes: 'eyes',
            birdPlumage: 'plumage',
            birdTailBack: 'tail',
            birdTailFront: 'tail',
            birdWingsBack: 'wings',
            birdWingsFront: 'wings'
          })
      }
    );
  }

  public get flock() {
    return V.MoreTransformations.raven;
  }

  /** 日间鸟群共用每日互动次数，不打断追猎、昏厥或已排定的场景。 */
  public get available(): boolean {
    return (
      ['forest', 'churchyard', 'park'].includes(V.location) &&
      (V.location !== 'park' || (Time.hour >= 7 && Time.hour < 10) || (Time.hour >= 16 && Time.hour < 19)) &&
      V.combat !== 1 &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.possessed &&
      V.foresthunt < 1 &&
      V.stress < V.stressmax &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      Time.dayState !== 'night' &&
      !Weather.bloodMoon
    );
  }

  public get search(): boolean {
    return this.available && !this.flock.met && this.flock.searched !== Math.floor(Time.days);
  }

  public get food(): string | undefined {
    return ['blackberry', 'strawberry', 'apple'].find(key => (V.foodstuff?.[key]?.amount ?? 0) > 0);
  }

  public get feed(): boolean {
    return this.available && this.flock.fed !== Math.floor(Time.days) && this.food !== undefined && !window.pcAreArmsBound('both');
  }

  public get call(): boolean {
    return this.available && this.flock.met && this.flock.called !== Math.floor(Time.days) && !V.daily.no_sing && !V.worn.face.type.includes('gag');
  }

  public get preen(): boolean {
    return this.available && this.flock.met && this.flock.preened !== Math.floor(Time.days) && isTransformationPartEnabled('raven', 'plumage') && !window.pcAreArmsBound('both');
  }

  /** 奖励只在玩家选择动作时结算，正文重绘与读档不会重复增加点数。 */
  public act(action: 'search' | 'visit' | 'follow' | 'feed' | 'call' | 'preen'): boolean {
    if (!this.available) return false;
    let gain = 0;
    let minutes = 5;
    switch (action) {
      case 'search':
        if (!this.search) return false;
        this.flock.searched = Math.floor(Time.days);
        gain = maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) <= (V.location === 'forest' ? 75 : 100) ? 5 : 0;
        minutes = 15;
        break;
      case 'visit':
        if (!this.flock.met) return false;
        break;
      case 'follow':
        if (this.flock.met || V.location !== 'forest') return false;
        gain = 5;
        minutes = 15;
        V.forest = Math.min(100, V.forest + 10);
        break;
      case 'feed': {
        if (!this.feed) return false;
        const food = this.food!;
        V.foodstuff[food].amount--;
        gain = this.flock.met ? 2 : 5;
        this.flock.fed = Math.floor(Time.days);
        V.MoreTransformations.shrine.feeds = Math.min(3, V.MoreTransformations.shrine.feeds + 1);
        break;
      }
      case 'call':
        if (!this.call) return false;
        gain = 1;
        minutes = 10;
        this.flock.called = Math.floor(Time.days);
        break;
      case 'preen':
        if (!this.preen) return false;
        gain = 1;
        minutes = 10;
        this.flock.preened = Math.floor(Time.days);
        break;
      default:
        return false;
    }
    this.flock.met ||= action !== 'search' || gain > 0;
    this.flock.origin = V.location === 'park' ? 'Park' : V.location === 'churchyard' ? 'Churchyard' : 'Forest';
    this.flock.action = action;
    // 使用原版宏，使转化压制、时间事件和森林追猎计时继续正常结算。
    const progress = gain ? `<<transform 'raven' ${gain}>>` : '';
    const effect = action === 'preen' ? '<<stress -3>>' : action === 'call' ? '<<tiredness 1>>' : '';
    maplebirch.SugarCube.Wikifier.wikifyEval(`${progress}<<pass ${minutes}>>${effect}`);
    return true;
  }

  /** 只供已核对的击打结算使用，不修改通用 pain 或 violence 宏。 */
  public get armour(): number {
    return V.combat === 1 && isTransformationPartEnabled('traits', 'ravenFeathers') ? 0.85 : 1;
  }

  public get speech(): number {
    return V.combat === 1 && (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6 ? 1.25 : 1;
  }

  /** 与原版复合犄角一样按转化阶段解锁，镜子开关只控制外观。 */
  public get omen(): boolean {
    return (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6 && V.fallenangel >= 4;
  }

  public get retry(): boolean {
    return this.omen && this.flock.disparaged === 1;
  }
}
