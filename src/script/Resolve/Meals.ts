import type Resolve from '@/module/Resolve';

const lunches = ['canteen_1', 'canteen_5', 'canteen_6', 'canteen_kylar_gaze', 'canteen_kylar_harass'];
const prisonMeals: Record<string, string> = { wake: 'porridge', lunch: 'potato_soup', dinner: 'prison_dinner' };

export default function Meals(core: typeof maplebirch, resolve: Resolve): void {
  const { State } = core.dynamic;
  const { macro } = core.tool;
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-resolve-consult', passage: 'Hospital Foyer' }, { widget: 'deadwood-reblooms-kitchen-meal', passage: 'Soup Kitchen' });
  macro.before(
    'kitchenDisplay',
    function () {
      if (V.passage === 'Kitchen') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-kitchen-meal>>');
    },
    ':storyinit'
  );

  const meals: Record<string, string | (() => void)> = {
    'Beach Milkshake': 'milkshake',
    'Passout Beach Heatstroke Lemonade End': 'lemonade',
    'Farm Breakfast Just': 'tea',
    'Temple Vigil End 2': 'hot_cocoa',
    'Temple Vigil End Sydney 2': 'hot_cocoa',
    'Canteen Milkshake': 'milkshake',
    'Canteen Lunch Sandwich Finish': 'school_lunch',
    'Canteen Lunch Whitney Fake Pee': 'school_lunch',
    'Canteen Robin Whitney': 'school_lunch',
    'Forest Cabin Dinner': 'cabin_dinner',
    'Avery Office Lunch Break End': 'takeaway',
    'Cafe Coffee Finish': 'coffee',
    'Cafe Cream Bun': 'deluxe_cream_bun',
    'Cafe Eat': () => {
      if (typeof V.phase === 'string') resolve.eat(V.phase);
    },
    'Gwylan Ocean Breeze Watch': () => {
      if (V.phase2 === 1 && typeof V.phase === 'string') resolve.eat(V.phase, V.phase === 'milkshake' ? 0.5 : 1);
    },
    'Cliff Street Dish Handout Accept': () => resolve.eat(V.cliffDish),
    'Farm Breakfast': () => resolve.eat(['fruit_salad', 'crepes', 'tart', 'full_english_breakfast', 'omelette'][Math.clamp(Math.ceil(V.rng / 20) - 1, 0, 4)]),
    'Farm Breakfast Tea Receive': () => {
      if (C.npc.Alex.lust < 20) resolve.eat('tea');
    },
    'Robin Chocolate': () => {
      if (!Memories.Robin.has('firstHotChocolateStandVisit')) resolve.eat('hot_cocoa');
    },
    'Robin Gifts Lemonade Share': () => resolve.eat('lemonade', 0.5),
    'Eden Dinner': () => {
      if (V.phase === 1) resolve.eat('cabin_dinner');
    },
    'Mansion Breakfast Avery Table End': () => {
      if (V.phase !== 1) resolve.eat('simple_breakfast');
    },
    'Mansion Breakfast Avery Bite': () => {
      if (V.phase === 1) resolve.eat('simple_breakfast', 0.125);
    },
    'Avery Office Lunch Break Feed 2': () => {
      if (V.phase === 0) resolve.eat('takeaway', 0.25);
    },
    // 狱中三餐最后都去祷告。打翻后没吃到的那一支也会去。
    'Prison Breakfast Prayer': () => {
      const dish = prisonMeals[V.prison.schedule];
      if (!dish || V.passagePrev === 'Prison Breakfast Lick Refuse') return;
      // 原版随餐给吸管，晚餐只能喝汤，吃不到肉。
      const straw = V.worn.face.type.includes('gag');
      resolve.eat(straw && dish === 'prison_dinner' ? 'prison_soup' : dish, 1, straw);
    },
    'Balloon Consume': () => {
      if (V.phase === 'ask') return;
      if (['popcorn', 'ask_eat', 'park'].includes(V.phase)) return resolve.eat('balloon_popcorn');
      resolve.eat(V.phase === 'cold drink' ? 'lemonade' : Time.season === 'winter' ? 'hot_cocoa' : 'balloon_hot_cider');
    }
  };
  State.add('gate', 'deadwood-reblooms-meals', {
    extra: { passage: Object.keys(meals) },
    action: () => {
      const meal = meals[V.passage];
      if (typeof meal === 'string') resolve.eat(meal);
      else meal();
    }
  });

  macro.before('wearProp', function () {
    const prop = this.args[0];
    if ((V.passage === "Robin's Lemonade" || V.passage === "Robin's Lemonade Purchase") && prop === 'lemonade') resolve.eat('lemonade');
    if ((V.passage === 'Robin Chocolate Purchase' || V.passage === 'Park' || V.passage === 'Park Streak Robin') && prop === 'hot cocoa') resolve.eat('hot_cocoa');
  });

  // 罗宾在场时，分奶昔和复习共用 phase2 = 2。喝完沿用原版看海的分支。
  State.add('gate', 'deadwood-reblooms-share-milkshake', {
    extra: { passage: ['Gwylan Ocean Breeze Watch'] },
    cond: () => V.phase === 'milkshake' && [2, 3, 4].includes(V.phase2),
    output: 'deadwood-reblooms-share-milkshake'
  });
  core.tool.defineS('deadwood-reblooms-share-milkshake', () => {
    const share = V.phase2;
    V.phase2 = 0;
    resolve.eat('milkshake', share === 4 ? 1 / 3 : 0.5);
    const text =
      share === 4
        ? lanSwitch('You set the milkshake between the three of you. Robin passes out the straws.', '你把奶昔放在桌子正中，罗宾给每人分了根吸管。')
        : share === 3
          ? lanSwitch('You slide the glass towards Robin. You each take a straw.', '你把奶昔往罗宾那边推了推。你们一人一根吸管。')
          : lanSwitch('“Leave some for me, dear.” Gwylan slips a second straw into your milkshake.', '“给我留点，亲爱的。”格威岚往你的奶昔里插了根吸管。');
    return '<<wearProp "milkshake">>' + text + '<br><br>';
  });

  // 点餐后可能被打断。只有吃完回店内的链接会结束事件，途中仅用 phaseless 清场。
  macro.before('endevent', function () {
    if (!this.args.length && (V.phase === 'pancakes' || V.phase === 'crepes') && (V.passage === 'Cafe Pancakes' || V.passage.startsWith('Cafe Exhibitionism Legs Part'))) resolve.eat(V.phase);
  });

  // lunchEaten 在制止欺凌时也会置位。只给抽中的用餐事件结算。
  macro.before(
    'addinlineevent',
    function () {
      if (V.passage === 'Canteen Lunch' && lunches.includes(this.args[0])) this.payload[0].contents += '<<nourish "school_lunch">>';
    },
    ':storyinit'
  );
  macro.before('canteenlunchoptions', () => {
    const { passage, phase, rng } = V;
    if (
      passage === 'Canteen Lunch Sandwich' ||
      passage === 'Canteen Lunch Whitney Dog Bowl' ||
      (passage === 'Canteen Lunch Invite' && (phase !== 0 || rng < 51)) ||
      (passage === 'Canteen Lunch Unpopular Student' && phase !== 1)
    )
      resolve.eat('school_lunch');
  });

  // 同桌事件可能先问要不要吃、转去医务室或继续对话。原版在吃完后才给出课间去向。
  State.add('append', 'deadwood-reblooms-companion-lunch', {
    extra: {
      match: /^(?:Canteen Lunch (?:Robin|Kylar$|Sydney|Fight Finish)|Canteen Kylar Whitney|Kylar Canteen|Sydney (?:Kylar Bodywriting|Canteen)|Lunch Fight Stay|Deadwood Reblooms Sydney Lunch)\b/
    },
    cond: () => {
      const mod = core.get('DeadwoodReblooms')!;
      return mod.link('History Classroom') || mod.link('Canteen Stay');
    },
    action: () => resolve.eat('school_lunch', V.passage === 'Kylar Canteen Kiss' ? 0.5 : 1)
  });
}
