import { contents, loan } from '@/module/Equipment/Carry';
import { isHand } from '@/module/Equipment/Hands';
import source from '@/assets/Equipment/loans.yaml';

const removeWorn = new Set(['Gwylan Talk Clothes Halloween 3', 'Gwylan Talk Clothes Flowers End', 'Doren Beach Volunteer', 'Nightmare Mine End', 'Bird Tower Look', 'Home Balloon']);

export default function Recovery(core: typeof maplebirch): void {
  const { hands } = core.get('Equipment')!;
  const { macro } = core.tool;

  const loans = core.yaml.load(source) as Record<string, Record<string, string>>;
  macro.after(
    'equipClothesItemFromDefault',
    function () {
      const [slot] = this.args;
      const place = loans[V.passage]?.[slot];
      if (place) V.worn[slot][loan] = place;
    },
    ':storyinit'
  );

  // 原版发戏服后直接改颜色或耐久。衣物被锁住、没换成功时，保留进场时的数值。
  core.dynamic.State.add('append', 'deadwood-reblooms-costume', {
    extra: { passage: ['English Play Prep', 'Danube Apron', 'Brothel Show'] },
    action: () => {
      const before = core.SugarCube.State.current!.variables.worn as typeof V.worn;
      for (const slot of Object.keys(loans[V.passage])) {
        const item = V.worn[slot];
        if (item[loan] || !item.index || item.index !== before[slot].index) continue;
        item.integrity = before[slot].integrity;
        item.colour = before[slot].colour;
      }
    }
  });

  core.dynamic.State.add('gate', 'deadwood-reblooms-gwylan-hands', {
    extra: { passage: ['Gwylan Hypnosis Start 2'] },
    action: () => {
      if (!V.worn.handheld.index && V.worn.handheld_left.index) core.SugarCube.Wikifier.wikifyEval('<<generalUndress "gwylanHypno" "handheld_left">>');
    }
  });

  // 巨鹰抓人时原版只检查主手。若逃脱，物品仍留在原来的手里。
  const hawk = { passage: ['Moor Bird Still', 'Moor Bird Resist'] };
  core.dynamic.State.add('gate', 'deadwood-reblooms-hawk-grip', {
    extra: hawk,
    action: () => {
      if (!V.worn.handheld.index && V.worn.handheld_left.index && hands.swap()) T.hawk_grip = V.worn.handheld;
    }
  });
  core.dynamic.State.add('append', 'deadwood-reblooms-hawk-release', {
    extra: hawk,
    action: () => {
      if (T.hawk_grip === V.worn.handheld) hands.swap();
    }
  });

  // 原版脱下整套衣物会逐件复制到衣柜。只拦截本次正要归还的借物。
  for (const name of ['generalUndress', 'carriedSend']) {
    macro.wrap(
      name,
      function (next) {
        const [place, slot] = this.args;
        const outfit = name === 'generalUndress' ? V.worn : V.carried;
        if (!outfit[slot]?.[loan] || !(place === 'wardrobe' || V.wardrobes[place])) return next();
        const skip = setup.wardrobeSkip;
        const start = skip.length;
        for (const key in outfit) if (outfit[key][loan] === outfit[slot][loan]) skip.push(outfit[key].name);
        try {
          return next();
        } finally {
          skip.length = start;
        }
      },
      ':storyinit'
    );
  }

  // 舞蹈室分件取回时，原版只按名字查找。穿回该地点的实物，整套换回时仍由原版收尾。
  macro.wrap(
    'storeloaditem',
    function (next) {
      const [item, slot] = this.args;
      if (!isHand(slot)) return next();
      if (!item || !V.store[slot].some((piece: { location: string }) => piece.location === item.location)) return;
      new core.SugarCube.Wikifier(this.output, `<<generalStoreon ${JSON.stringify(item.location)} "${slot}">>`);
      const wet = slot.replace(/_/g, '') + 'wet';
      V[wet] = V[wet + 'stage'] = 0;
    },
    ':storyinit'
  );

  for (const name of ['generalOn', 'generalStoreon']) {
    macro.wrap(
      name,
      function (next) {
        const [first, second, mode] = this.args;
        const stored = name === 'generalStoreon';
        const slot = stored ? second : first;
        // 餐厅先把衣物脱到 carried，再取回原装。两个位置都只收走本次借物。
        if (stored && first && !mode) {
          for (const gear of [V.worn, V.carried]) {
            if (gear[slot][loan] === first) gear[slot] = clone(setup.clothes[slot][0]);
          }
        }
        if (!isHand(slot)) return next();
        if (stored && mode === 'check') return next();
        const item = stored ? V.store[slot].find((piece: { location: string }) => piece.location === first) : V.carried[slot];
        if (!item) return next();
        const equip = !stored || (!['wardrobe', 'delete', 'return'].includes(mode) && !V.wardrobes[mode] && !T.equipSkip?.[slot]);
        if (equip && item.index && stored && V.worn[slot].cursed) {
          // 原版会把被诅咒装备挡住的寄存物留在原地，出狱后便无法取回。
          if (!item.temp && !setup.wardrobeSkip.includes(item.name)) {
            item.location = 0;
            hands.return(item);
          }
          V.store[slot].splice(V.store[slot].indexOf(item), 1);
          return;
        }
        if (equip && item.index && !hands.prepare(item, slot)) {
          const other = slot === 'handheld' ? 'handheld_left' : 'handheld';
          if (!hands.prepare(item, other) || !hands.swap()) {
            if (!stored) return new core.SugarCube.Wikifier(this.output, `<<carriedSend "wardrobe" "${slot}">>`);
            this.args[2] = 'wardrobe';
          }
        }
        const result = next();
        if (slot === 'handheld_left' && stored) hands.collect();
        hands.refresh();
        return result;
      },
      ':storyinit'
    );
  }

  for (const name of ['storeload', 'returnCarried', 'carriedSend', 'storeItem']) {
    macro.after(
      name,
      function () {
        if ((name === 'carriedSend' || name === 'storeItem') && this.args[1] !== 'handheld_left') return;
        hands.collect();
        hands.refresh();
      },
      ':storyinit'
    );
  }

  // 掸子挂回塔里，不随换下的衣物再送一把到衣柜。
  macro.before(
    'handheldon',
    () => {
      if (V.passage === 'Bird Tower' && V.worn.handheld.name === 'feather duster') hands.hold('handheld', clone(setup.clothes.handheld[0]));
    },
    ':storyinit'
  );

  macro.wrap(
    'generalRuined',
    function (next) {
      const [slot] = this.args;
      // 试装结束、赠送气球和拆布只消耗眼前这一件，不动暂时放下的物品。
      if (removeWorn.has(V.passage)) this.args[2] = 'worn';
      const worn = V.worn[slot];
      const carried = V.carried[slot];
      if (worn?.[loan] || carried?.[loan]) this.args[2] ??= worn[loan] ? 'worn' : 'carried';
      const ruin = () => {
        const item = this.args[2] === 'carried' ? carried : worn;
        if (!item?.[loan] && V.passage !== 'Home Balloon' && V.passage !== 'Bird Tower Look') return next();
        const noRebuy = T.noRebuy;
        T.noRebuy = true;
        try {
          return next();
        } finally {
          if (noRebuy === undefined) delete T.noRebuy;
          else T.noRebuy = noRebuy;
        }
      };
      if (!isHand(slot)) return ruin();
      if (hawk.passage.includes(V.passage) || this.contextHas(ctx => ctx.name === 'bind' || ctx.name === 'unbind')) this.args[2] = 'worn';
      if (this.contextHas(ctx => ctx.name === 'generalSteal')) {
        const strip = this.contextHas(ctx => ctx.name === 'generalSteal' && ctx.args[1] === 'strip');
        this.args[2] = strip && worn.index && !worn.cursed && !worn.type.includes('heavy') ? 'worn' : 'carried';
      }
      const result = ruin();
      // 原版补购的是空包。只有原件确实离手，才把里面的物品各自送回衣柜。
      for (const item of [worn, carried]) {
        if (item === V.worn[slot] || item === V.carried[slot]) continue;
        for (const piece of item[contents] ?? []) if (piece) hands.return(piece);
        if (item.type.indexOf('fishing_rod') !== -1) delete V.fishing.currentBait;
      }
      if (slot === 'handheld_left') hands.collect();
      hands.refresh();
      return result;
    },
    ':storyinit'
  );
}
