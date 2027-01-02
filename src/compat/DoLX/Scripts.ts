import { contents } from '@/module/Equipment/Carry';

type Change = [RegExp, string];

export default class Scripts {
  public static register(core: typeof maplebirch): void {
    const loader = core.host.modLoader;
    const patch = (file: string, changes: Change[]) => loader.defineTwineAsset('script', 'game/' + file, text => loader.replace(text, changes, 'Deadwood Reblooms DoLX ' + file), 'patch');
    // DoLX 在每次绘制时查询可选美化包。缺包时 ModLoader 会逐帧报错。
    if (!core.modUtils.getModListNameNoAlias().includes('Ray Art Mod(for DoLP)')) {
      for (const file of ['03-JavaScript/00-libs/renderer.js', 'base-clothing/canvasmodel-img.js', '04-Variables/canvasmodel-main.js']) {
        patch(file, [[/window\.modUtils\?\.getAnyModByNameNoAlias\("Ray Art Mod\(for DoLP\)"\)/g, 'false']]);
      }
    }
    // 宠物模型也会运行玩家的围巾遮挡逻辑，但没有围巾层。部分立绘没有独立的手部细节层。
    patch('04-Variables/canvasmodel-main.js', [
      [/if \(this\.layers\.scarf\.show && !options\.hide_all\)/, 'if (this.layers.scarf?.show && !options.hide_all)'],
      [/!layer\.show \|\| layer\.z >= this\.layers\.scarf\.z/, '!layer?.show || layer.z >= this.layers.scarf.z']
    ]);
    const romance = core.get('Romance');
    const finance = core.get('Finance');
    const rent = 'maplebirch.get("DeadwoodReblooms").rent';
    const time: Change[] = [];
    if (romance || finance) {
      patch('overworld-town/special-kylar/kylar-functions.js', [
        [
          /function kylarCafeAvailable\(minutes = 0\) \{/,
          '$&\nif (V.kylar.searchingForPc || maplebirch.get("Romance")?.kylar.busy || maplebirch.get("Finance")?.realEstate.outings.overlaps("Kylar", minutes)) return false;'
        ]
      ]);
      time.push(
        // 旧档可能保留催租天数或避难所拒付次数。买断和赶走贝利后都不再触发追租。
        [/function (?:isRentDue|isBaileyLookingForPlayer)\(\) \{/g, '$&\nif (' + rent + '.pcFree) return false;'],
        [/!V\.robin\.rent\.pcPaysForRobin &&(?=\s*V\.robin\.rent\.missedPayments >=)/, rent + '.robinPays &&']
      );
    }
    if (romance) {
      // Robin.settle 另计升级、家教和店铺收入。只给一次底薪，保留咖啡馆对已出勤班次的结算。
      time.push([
        /V\.robin\.money\.savings \+= robinStandWeeklyTick\(\);/,
        'if (!' + rent + '.admitted) V.robin.money.savings += (V.robin.stayedUp ? 250 : 300) + (V.robin.money.balloonStandBonus || 0);'
      ]);
      patch('overworld-town/special-robin/DoLXAddition/system-robin.js', [
        [/function robinCafe(?:ShiftNow|IntroAvailable|TellAvailable|ResolutionAvailable)\(\) \{/g, '$&\nif (!maplebirch.get("Romance").robin.available) return false;'],
        [
          /if \(!Time\.schoolDay\) return false;/,
          '$&\nif (V.robinbreakupCooldown || (V.halloween === 1 && Time.monthDay === 31) || (V.englishPlay === "ongoing" && V.englishPlayDays === 0) || V.Romance.robin.tutor_week.includes(maplebirch.get("Romance").robin.tutoring.day(Time.date))) return false;'
        ],
        [/function robinStandSelfSufficiencyReady\(\) \{[\s\S]*?\n\}/, 'function robinStandSelfSufficiencyReady() { return false; }'],
        [/function robinStandRent\(\) \{[\s\S]*?\n\}/, 'function robinStandRent() { return maplebirch.get("Romance").robin.rent.due; }'],
        [
          /if \(!robinCafeClosed\(\) && Time\.isWeekEnd\(\) && Weather\.precipitation === "rain"\)/,
          'if (maplebirch.get("Romance").robin.available && !robinCafeClosed() && Time.isWeekEnd() && Weather.precipitation === "rain")'
        ],
        [
          /if \(V\.robin\.punishment\.current !== "none" [^\n]+return;\s*(?=cafe\.shifts\+\+;)/,
          // 按出勤时的日程记工。下班后受伤或受罚不抹掉已经上的班。
          'const robin = maplebirch.get("Romance").robin;\nconst schedule = V.Romance.robin.schedule;\nif (schedule.work_day !== robin.tutoring.day(Time.yesterday) || schedule.work !== "cafe") return;\n'
        ]
      ]);
    }
    if (finance || romance || core.get('LifeSimulation')) {
      // 两条午夜分支只在到期且有押金时核算。现金和银行存款留给玩家当面支付。
      time.push(
        [/V\.baileyDeposit >= V\.bailey\.rent\.amount \+ \(V\.bailey\.rent\.extraForChildren \|\| 0\)/g, 'V.bailey.rent.daysUntilDue <= 0 && V.baileyDeposit > 0 && ' + rent + '.bill.balance === 0'],
        [/V\.baileyDeposit -= V\.bailey\.rent\.amount \+ \(V\.bailey\.rent\.extraForChildren \|\| 0\);/g, 'wikifier(\'deadwood-reblooms-rent-settle "deposit"\');']
      );
    }
    if (finance) {
      // 来宾仍受庄园作息限制，只有收养关系会代付房租。商务往来不自动占用周六晚的约会时段。
      time.push(
        [/else if \(hasMansion\) \{/, 'else if (isAveryPayingBailey() !== 0) {'],
        [/if \(!V\.avery_mansion \|\| C\.npc\.Avery\.state === "dismissed"\) return 0;/, 'if (!livesInAveryMansion() || C.npc.Avery.state === "dismissed") return 0;']
      );
      patch('03-JavaScript/named-npc.js', [
        [/function livesInAveryMansion\(\) \{/, '$&\nif (V.Finance?.company.avery.mansion_guest) return false;'],
        [/Time\.hour === 20 && !V\.averydatedone(?=\) V\.avery_mansion\.schedule = "date")/, '$& && (!V.Finance?.company.avery.business_only || V.averydate === 1)']
      ]);
    }
    if (core.get('LifeSimulation')) {
      // ReplacePatcher 已接入第一个分支，只补未接入的欠租分支。
      time.push(
        // DoLX 每天重算基础房租。历史欠款只在当周房租完成倍率计算后加回一次。
        [/wikifier\("rentmod"\);/, '$&\nV.bailey.rent.amount += V.LifeSimulation.bailey_rent_debt;'],
        [
          /V\.bailey\.rent\.unpaidRentMoney = 0;(?=\s*\}\s*\} else \{\s*V\.bailey\.rent\.daysUntilDue--)/,
          '$&\nV.bailey.rent.amount -= V.LifeSimulation.bailey_rent_debt;\nV.LifeSimulation.bailey_rent_debt = 0;'
        ],
        [
          /V\.bailey\.rent\.unpaidRentMoneyLifetime \+= V\.bailey\.rent\.amount \+ \(V\.bailey\.rent\.extraForChildren \|\| 0\);(?!\s*maplebirch\.get\(["']LifeSimulation["']\))/g,
          '$& maplebirch.get("LifeSimulation").rent.miss();'
        ]
      );
    }
    if (core.get('Breakthroughs')) {
      // 框架负责形态变化。DoLX 还会在查询有效等级和积累值时单独排除其余神圣形态。
      const active = '(V.Breakthroughs && maplebirch.get("Breakthroughs").trinity.active)';
      patch('03-JavaScript/transformations-state.js', [
        [/if \(!\["demon", "fallen", "angel"\]\.includes\(name\)\)/, 'if (' + active + ' || !["demon", "fallen", "angel"].includes(name))'],
        [/if \(name === "angel" && \(this\.effectiveLevel\("demon"\)/, 'if (!' + active + ' && name === "angel" && (this.effectiveLevel("demon")']
      ]);
      // 预设导入、导出和预览共用这两个范围。随机建档沿用 DoLX 原有档位。
      patch('03-JavaScript/save.js', [
        [
          /else if \(type === "general"\) \{/,
          `$&
          for (const limit of [result.penissizemin, result.penissizemax]) {
            limit.randomNumbers = [0, 1, 2, 3, 4, 5, 6];
            limit.max = 7;
            limit.textMap[7] = window.settingValueNameFromValue("penissizemax", 7);
          }`
        ]
      ]);
      // DoLX 在初始变量创建前也会刷新疼痛值。
      patch('base-system/DoLXAddition/xchange/xchange.js', [[/V\.physiquesize,(?=\s*Number\(V\.AMCTraits\?\.physique\))/, 'V.physiquesize * (V.Breakthroughs?.lock.physique ? 1.25 : 1),']]);
    }
    if (time.length) patch('03-JavaScript/time.js', time);

    const stats: Change[] = [[/maplebirch\.get\("Breakthroughs"\)\?\.willpower\.absorbPain\(V\.pain\) \?\? V\.pain/, '(V.Breakthroughs ? ($&) : V.pain)']];
    if (finance) {
      // 枯木逢春刷卡后原宏只记账。现金够付时也不能让 HBSC 抢先扣款。
      stats.push([/const payByCard = amount < 0 && !optional\.cashOnly &&/, '$& (V.money + amount < 0 || !maplebirch.get("Finance").payment.merchant(source)) &&']);
    }
    patch('base-system/stat-changes.js', stats);

    const ingame: Change[] = [];

    // 专用背包和采集篮保留原有口袋。手持书包只给枯木逢春一份容量。
    if (core.get('Equipment')) {
      // 整套转移前先确认容量。取出旧包里的物品不要求还穿着它。
      ingame.push(
        [/const newW = resolveWardrobe\(newWardrobe\);/, '$&\nif (newW === V.wardrobes.inventory && (!handbagAvailable() || getWardrobeItemCount(newW) >= newW.space)) return false;'],
        [
          /if \(getWardrobeItemCount\(newW, true\) \+ toMove\.length \+ 1 > 3000\)/,
          'if (newW === V.wardrobes.inventory && getWardrobeItemCount(newW) + toMove.length + 1 > newW.space) return false;\n$&'
        ]
      );
      patch('03-JavaScript/wardrobe-actions.js', [
        [/function undoWardrobeDiscard\(undo\) \{\s*const wardrobe = selectWardrobe\(\);/, 'function undoWardrobeDiscard(undo) {\nconst wardrobe = undo.wardrobe ?? selectWardrobe();'],
        [/if \(target === "inventory"\) return handbagHasRoomFor\(item\);/, 'if (target === "inventory") return handbagAvailable() && handbagHasRoomFor(item);'],
        [/function sendWardrobeItem\(item, target\) \{/, '$&\nif (target === "inventory" && !hasWardrobeRoomFor(item, target)) return false;']
      ]);
      patch('base-clothing/DoLXAddition/x_wardrobes.js', [
        // 背包按实际件数占格，计数、购物和直接转移都包含外衣等槽位。
        [/if \(allSlots \|\| !\["over_upper"/, 'if (wardrobe === V.wardrobes.inventory || allSlots || !["over_upper"'],
        [
          /wardrobe\[slot\]\.length = 0;/,
          'const saved = wardrobe[slot].flatMap(item => item?.' + contents + ' || []);\n$&\nfor (const piece of saved) if (piece) maplebirch.get("Equipment").hands.return(piece);'
        ]
      ]);
      patch('special-xchange/DoLXAddition/pocket/pocket.js', [
        [
          /for \(const carried of \[V\.worn && V\.worn\.bag, V\.worn && V\.worn\.handheld\]\) \{/,
          'for (const carried of [V.worn?.bag, V.worn?.handheld, V.worn?.handheld_left]) {\nif (carried && carried !== V.worn?.bag && carried.type?.indexOf("bookbag") >= 0) continue;'
        ],
        [/carried\.type\.includesAny\("bookbag", "foraging"\)/, 'carried.type.indexOf("bookbag") >= 0 || carried.type.indexOf("foraging") >= 0']
      ]);
    }
    if (ingame.length) patch('03-JavaScript/ingame.js', ingame);
    if (core.get('Countryside')) {
      // 鱼饵和调香都能使用自留食材。选料和真正扣料时分别核对待交货的数量。
      const available = 'maplebirch.get("Countryside").inventory.available';
      // 批次和保质期按总量管理。只在食用、喂食和冷藏入库时扣除订单预留。
      patch('special-xchange/DoLXAddition/pocket/pocket.js', [[/foodBatchCount\(key\) <= 0\) return undefined;/g, available + '(key) <= 0) return undefined;']]);
      patch('special-xchange/DoLXAddition/pocket/refrigerator.js', [
        [/let remaining = all \? foodBatchCount\(key\) : Math\.min\(1, foodBatchCount\(key\)\);/, 'let remaining = Math.min(all ? Infinity : 1, ' + available + '(key));']
      ]);
      patch('special-xchange/DoLXAddition/fishing/fishing-gear.js', [[/function baitLooseStock\(key\) \{[\s\S]*?\n\}/, 'function baitLooseStock(key) { return ' + available + '(key); }']]);
      for (const file of ['extraction', 'workstation', 'integration']) {
        patch('special-xchange/DoLXAddition/perfumery/' + file + '.js', [[/V\.foodstuff\[(id|entry\.id|source)\]\?\.amount \|\| 0/, available + '($1)']]);
      }
    }
  }
}
