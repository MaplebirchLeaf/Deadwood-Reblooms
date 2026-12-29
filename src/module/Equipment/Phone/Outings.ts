import source from '@/assets/Equipment/Phone/outings.yaml';
import Debug from '../../DeadwoodReblooms/Debug';
import type { Invitation } from './Agenda';

declare function playerBellyVisible(): boolean;

const lines = maplebirch.yaml.load(source) as Record<string, Record<string, [string, string]>>;

function nearby(name: string, location: string): boolean {
  return V.location === location || V.NPCList.some((npc: { fullDescription?: string }) => npc?.fullDescription === name);
}

export function partner(name: string): boolean {
  const npc = C.npc[name];
  return npc.init === 1 && (npc.state === 'active' || (name === 'Whitney' && npc.state === 'rescued')) && isLoveInterest(name) && window.isPossibleLoveInterest(name);
}

function prepare(name: 'Robin' | 'Whitney' | 'Kylar', hour: number, minute = 0): void {
  const spring = new DateTime(Time.year + 1, 5, 10, hour, minute);
  Debug.date(spring.addDays((name === 'Kylar' ? 6 : 7) - spring.weekDay));
  maplebirch.SugarCube.Wikifier.wikifyEval('<<endevent>><<initnpc ' + name + '>>');
  Object.assign(C.npc[name], { state: 'active', love: 25, trauma: 0 });
  V.loveInterest.primary = name;
}

function swim(): boolean {
  return Time.hour >= 13 && Time.hour * 60 + Time.minute < 930 && partner('Robin') && Memories.Robin.has('firstLemonadeStandVisit') && !!maplebirch.get('Romance')?.robin.canSwim;
}

export const robin: Invitation = {
  offer() {
    if (Time.hour < 15 && swim() && !V.withRobin && !nearby('Robin', 'beach')) return 'swim-' + Time.date.midnight.timeStamp;
  },
  valid(key) {
    return key === 'swim-' + Time.date.midnight.timeStamp && swim();
  },
  call(key) {
    if (Time.hour < 14 || !robin.valid(key) || V.withRobin || nearby('Robin', 'beach')) return;
    return lanSwitch(...(C.npc.Robin.trauma >= 50 ? lines.swim.quiet : lines.swim.call));
  },
  retry: () => lanSwitch(...lines.swim.retry),
  variant: () => (T.buoys ? 'buoys' : C.npc.Robin.trauma >= 50 ? 'shallows' : 'after'),
  after: key => lanSwitch(...lines.swim[key]),
  schedule(key) {
    if (!key || !robin.valid(key)) return;
    return {
      at: Time.date.midnight.addHours(13).timeStamp,
      until: Time.date.midnight.addMinutes(930).timeStamp,
      title: lanSwitch('Swim with Robin', '和罗宾一起游泳'),
      detail: lanSwitch('Beach · Lemonade stand', '海滩 · 柠檬水摊')
    };
  },
  text: (_, part) => lanSwitch(...lines.swim[part]),
  debug() {
    prepare('Robin', 14);
    C.npc.Robin.love = 45;
    V.robin.romance = true;
    V.robin.punishment.current = 'none';
    V.robin.hurt.daysLeft = 0;
    V.robin.reunion.whichToPlay = undefined;
    delete V.robin.locationOverride;
    V.withRobin = 0;
    V.balloonStand.robin.status = 'unaffected';
    V.balloonStand.open = false;
    V.Romance.robin.asylum.status = 'home';
    V.Romance.robin.swim_day = -1;
    Memories.Robin.add('firstLemonadeStandVisit');
    return 'Beach';
  }
};

function breakfast(): boolean {
  // 清晨首次敲门有原版“不请自来”的独立对白。
  return (
    partner('Whitney') &&
    C.npc.Whitney.love >= 20 &&
    V.whitney_home_stage >= 3 &&
    V.whitney_home_invite >= 1 &&
    !V.whitneyReunionScene &&
    V.pillory.tenant.special.name !== 'Whitney' &&
    V.daily.fishing?.fishingPier?.whitney?.phase !== 'bet'
  );
}

function tension(): boolean {
  return V.whitney_home_stage === 3 && V.whitney_home_timer >= 21;
}

export const whitney: Invitation = {
  offer() {
    if (Time.weekDay !== 7 || Time.hour < 16 || Time.hour >= 21 || !breakfast() || nearby('Whitney', 'flats')) return;
    return 'breakfast-' + Time.tomorrow.midnight.timeStamp;
  },
  valid(key) {
    if (!breakfast()) return false;
    return key === 'breakfast-' + Time.tomorrow.midnight.timeStamp || (key === 'breakfast-' + Time.date.midnight.timeStamp && Time.hour < 9 && !V.daily.whitney.breakfast_done);
  },
  call(key) {
    if (Time.hour < 7 || key !== 'breakfast-' + Time.date.midnight.timeStamp || !whitney.valid(key) || nearby('Whitney', 'flats')) return;
    return lanSwitch(...(tension() ? lines.breakfast.quiet : lines.breakfast.call));
  },
  retry: () => lanSwitch(...lines.breakfast.retry),
  variant: () => (tension() ? 'anger' : 'after'),
  after: key => lanSwitch(...lines.breakfast[key]),
  schedule(key) {
    if (!key || !whitney.valid(key)) return;
    const at = new DateTime(Number(key.split('-')[1])).addHours(7).timeStamp;
    return {
      at,
      until: at + 2 * TimeConstants.secondsPerHour,
      title: lanSwitch('Breakfast with Whitney', '和惠特尼吃早饭'),
      detail: lanSwitch('Barb Street · Whitney’s flat', '倒钩街 · 惠特尼的公寓')
    };
  },
  text: (_, part) => lanSwitch(...lines.breakfast[part]),
  debug() {
    prepare('Whitney', 18);
    Object.assign(V, { whitneyromance: 1, whitney_home_stage: 4, whitney_home_invite: 1, whitney_home_timer: 0 });
    delete V.whitneyReunionScene;
    V.daily.whitney.breakfast_done = false;
    if (V.pillory.tenant.special.name === 'Whitney') V.pillory.tenant.special.name = '';
    if (V.daily.fishing?.fishingPier?.whitney?.phase === 'bet') delete V.daily.fishing.fishingPier.whitney;
    V.Romance.whitney.music_day = Time.days - 1;
    return 'Barb Street';
  }
};

export const kylar: Invitation = {
  offer() {
    if (Time.weekDay !== 6 || Time.hour < 18 || Time.hour >= 20 || nearby('Kylar', 'kylar_manor')) return;
    const key = 'game-' + Time.days;
    if (kylar.valid(key)) return key;
  },
  valid(key) {
    return key === 'game-' + Time.days && Time.hour < 22 && C.npc.Kylar.love >= 40 && window.isPossibleLoveInterest('Kylar') && !V.kylar.stalking.inProgress && !!maplebirch.get('Romance')?.kylar.game;
  },
  call(key) {
    if (Time.hour < 19 || !kylar.valid(key) || nearby('Kylar', 'kylar_manor')) return;
    return lanSwitch(...(C.npc.Kylar.rage >= 50 ? lines.game.jealous : lines.game.call));
  },
  retry: () => lanSwitch(...lines.game.retry),
  variant: () => (C.npc.Kylar.rage >= 50 ? 'drawer' : 'after'),
  after: key => lanSwitch(...lines.game[key]),
  schedule(key) {
    if (!key || !kylar.valid(key)) return;
    return {
      at: Time.date.midnight.addHours(18).timeStamp,
      until: Time.date.midnight.addHours(22).timeStamp,
      title: lanSwitch('Games with Kylar', '和凯拉尔玩游戏'),
      detail: lanSwitch('Manor · Kylar’s room', '庄园 · 凯拉尔的房间')
    };
  },
  text: (_, part) => lanSwitch(...lines.game[part]),
  debug() {
    prepare('Kylar', 18, 30);
    Object.assign(C.npc.Kylar, { love: 100, rage: 10 });
    V.kylar.romance = true;
    V.kylar.stalking.inProgress = false;
    V.englishPlayDays = 1;
    V.Romance.kylar.game_day = -1;
    Memories.Kylar.add('pcSleptAtManor');
    maplebirch.npc.memory('Kylar').add('deadwood-reblooms:stay');
    if (maplebirch.get('Finance')) {
      const { residents } = V.Finance.real_estate;
      for (const [home, names] of Object.entries(residents)) residents[home] = names.filter(name => name !== 'Kylar');
    }
    return 'Manor Kylar Room';
  }
};
