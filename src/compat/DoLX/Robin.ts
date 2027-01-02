import Bailey from '../Bailey';
import Rent from './Rent';

export default class Robin {
  public static register(core: typeof maplebirch): void {
    const { widgetPassage, locationPassage } = core.tool.zone;
    const { robin } = core.get('Romance')!;
    const { rent } = robin;
    const lease = core.get('DeadwoodReblooms')!.rent;
    const independent = () => V.robinStand?.selfSufficient === 1;
    const defaults = Object.getPrototypeOf(rent);
    // DoLX 在框架周结前发薪，周报只补记实发金额。预计收入只算已经出勤的班次。
    const settle = robin.settle.bind(robin);
    robin.settle = () => {
      const state = V.Romance.robin;
      const week = state.week;
      settle();
      if (week >= 0 && state.week > week) state.weekly_income = (lease.admitted ? 0 : state.weekly_income) + (V.robinCafe?.lastWage || 0);
    };
    Object.defineProperty(robin, 'estimate', {
      configurable: true,
      get() {
        const estimate = Reflect.get(Object.getPrototypeOf(robin), 'estimate', robin);
        const cafe = V.robinCafe;
        if (cafe?.weekShifts > 0) {
          const { robinCafeShiftWage } = window as typeof window & { robinCafeShiftWage(): number };
          estimate.income += (cafe.weekShifts + Math.min(cafe.rainDays || 0, 2)) * robinCafeShiftWage();
        }
        return estimate;
      }
    });
    // 全额代付只付押金抵扣后的账单。补差额时还要扣除玩家能动用的两家银行活期款。
    Object.defineProperties(rent, {
      debt: { configurable: true, get: () => (independent() ? (lease.robinFree ? 0 : V.robinStand.owed || 0) : Reflect.get(defaults, 'debt', rent)) },
      reserve: { configurable: true, get: () => (independent() ? (lease.admitted ? 0 : rent.due + rent.debt) : Reflect.get(defaults, 'reserve', rent)) },
      firstFightDue: { configurable: true, get: () => !independent() && Reflect.get(defaults, 'firstFightDue', rent) },
      canAcceptSelfRent: { configurable: true, get: () => !independent() && Reflect.get(defaults, 'canAcceptSelfRent', rent) },
      bothDue: { configurable: true, get: () => (independent() ? !lease.pcFree && !lease.robinFree && robin.available : Reflect.get(defaults, 'bothDue', rent)) },
      canPay: {
        configurable: true,
        get() {
          if (!independent()) return Reflect.get(defaults, 'canPay', rent);
          const { balance } = Rent.bill();
          return V.bus === 'home' && V.Romance.robin.both_rent && balance > 0 && robin.affords(balance / 100) && Reflect.get(rent, 'present');
        }
      },
      pcRent: { configurable: true, get: () => Rent.bill().balance },
      shortfall: { configurable: true, get: () => Math.max(0, Rent.bill().balance - setup.inflation.rentPayable()) }
    });
    // DoLX 自立仍会因欠租而中断，不能把它永久记作枯木的自立剧情或授予成就。
    const canCombine = Object.getOwnPropertyDescriptor(lease, 'canCombine')!.get!;
    Object.defineProperty(lease, 'canCombine', { configurable: true, get: () => !independent() && canCombine.call(lease) });
    const selfRent = '($Romance.robin.self_rent or $robinStand?.selfSufficient is 1)';
    const paidByPlayer = '($robin.rent.pcPaysForRobin and $robinStand?.selfSufficient isnot 1 and !maplebirch.get("DeadwoodReblooms").rent.robinFree)';
    // 枯木自己的段落在原版段落注入之后才由加载器合并。
    core.once(':addon:patched', () => {
      const rules: Record<string, [RegExp, string][]> = {
        Accounts: [[/\$robin\.rent\.pcPaysForRobin/, paidByPlayer]],
        'Temple Confession Widgets': [[/\$robin\.rent\.pcPaysForRobin/, paidByPlayer]],
        'Romance Widgets': [
          [/\$Romance\.robin\.self_rent/, selfRent],
          [/!\$robin\.rent\.pcPaysForRobin/, '!' + paidByPlayer + ' and !($robinStand?.selfSufficient is 1 and $robinStand.owed gt 0)']
        ],
        'Market Widgets': [[/\$Romance\.robin\.self_rent/g, selfRent]],
        'Self Rent': [[/\$Romance\.robin\.self_rent/, selfRent]],
        Counter: [
          [
            /<<if \$phase2 is 'free'>>/,
            '<<if $phase2 is "free" and $robinStand?.selfSufficient is 1>><<lanSwitch \'Robin slides the money back to you. “My treat.”\' \'罗宾把钱推回来。“这杯我请。”\'>><br><br><<elseif $phase2 is "free">>'
          ]
        ]
      };
      const passages = Object.entries(rules).flatMap(([suffix, changes]) => {
        const passage = core.modUtils.getPassageData('Deadwood Reblooms Robin ' + suffix);
        return passage ? [{ ...passage, content: core.host.modLoader.replace(passage.content, changes, passage.name) }] : [];
      });
      core.modUtils.updatePassageDataMany(passages, true);
    });
    // 自立后只分可支配的盈余，先留足本周租金和旧欠，保留 DoLX 的最低储备和分成比例。
    const cushion = 'Math.max(800, maplebirch.get("Romance").robin.rent.reserve)';
    core.tool.inject({
      widgetPassage: {
        'Widgets Robin': [
          { src: '$robin.money.savings gte 900', to: '$robin.money.savings gte ' + cushion + ' + 100', expected: 1 },
          {
            src: 'Math.floor((($robin.money.savings - 800) / 2) * 0.7)',
            to: 'Math.floor(Math.max(0, $robin.money.savings - ' + cushion + ') * 7 / 20)',
            expected: 1
          }
        ],
        'Robin Independent Widgets': [{ src: '<<if $robinStand.selfSufficient is 1>>', to: '<<if ' + selfRent + '>>', expected: 1 }]
      },
      locationPassage: {
        'Balloon Robin Check-In 2': [{ srcmatchgroup: /\$robinStand\?\.selfSufficient is 1/g, to: '(' + selfRent + ' or maplebirch.get("DeadwoodReblooms").rent.robinFree)', expected: 2 }]
      }
    });
    // 自动转账已在收租界面完成，不能再追加替付或反抗的链接。
    core.tool.macro.after('rentpay', function () {
      if (this.args[0] === 'bank') T.robin_rent_offered = true;
    });
    // 只关闭摊位的第二套升级入口。摆摊事件、衣着、咖啡馆和旧档的返回链接仍能使用。
    for (const title of ['Widgets Robin', 'Robin Chocolate Widgets']) {
      core.tool.inject({
        widgetPassage: {
          [title]: [
            {
              srcmatch:
                /<<if \$robin\.hurt\.daysLeft is 0 and !\$robinbreakupCooldown and \$passage isnot "Robin Stand Business">>\s*<<highicon>><<link \[\[[^\n]+\|Robin Stand Business\]\]>>[^\n]+\s*<br>\s*<<\/if>>/,
              to: '',
              expected: 1
            }
          ]
        }
      });
    }
    locationPassage['Bath Molestation Finish'] = locationPassage['Bath Molestation Finish'].map(rule =>
      rule.to?.includes('bailey_defeated') ? { ...rule, srcmatch: /<<npc Bailey>><<person1>>\s*<<if \$bailey\.syndrome\.active>>[\s\S]*?<<trauma 6>>\s*<<\/if>>/ } : rule
    );
    // 离院后不再触发门厅的赴约、节日和偶遇。保留大厅原有的家庭事件。
    const present = '!$Romance.robin.bailey_defeated';
    core.tool.inject({
      widgetPassage: { 'Widgets Journal': Bailey.journal },
      locationPassage: {
        Flats: [{ src: '<<if $bailey.syndrome.active>>', to: `<<if ${Bailey.flat}>>`, expected: 1 }],
        Orphanage: [
          { src: '$bailey.mod.halloween.asked isnot Time.year', applybefore: Bailey.evening + ' and ', expected: 1 },
          { srcmatch: /<<if \$bailey\.mod\.dates\.pcStoodUp[\s\S]*?(?=<<effects>>)/, to: `<<if ${present}>>$&<</if>>`, expected: 1 },
          { src: '<<baileyDateWaiting>><<baileyHalloweenWaiting>><<baileyTF>><<baileyOrphanGossip>>', to: `<<if ${present}>>$&<</if>>`, expected: 1 },
          { src: 'and $bailey.mod.christmas.wrapped', to: `and ${present} $&`, expected: 1 },
          { src: '<<elseif $babyIntros and $babyIntros.Bailey', to: `<<elseif ${present} and $babyIntros and $babyIntros.Bailey`, expected: 1 }
        ],
        Garden: [{ src: '!$weekly.bailey.mod.lotusGarden', applybefore: present + ' and ', expected: 1 }]
      }
    });
    for (const rule of locationPassage.Orphanage ?? []) {
      if (rule.srcmatchgroup?.source.includes('bailey\\.reunionToPlay') && rule.applyafter?.includes('bailey_defeated')) rule.expected = 3;
    }
    for (const [title, expected] of [
      ['Widgets Text', 6],
      ['Widgets Combat', 2]
    ] as const) {
      const vow = widgetPassage[title].find(
        rule => rule.applyafter?.includes('temple_promised') && (rule.src === '$templePromised isnot _args[0]' || rule.srcmatchgroup?.source.includes('templePromised isnot _args'))
      );
      if (vow) {
        delete vow.src;
        vow.srcmatchgroup = /\$templePromised isnot _args\[0\]/g;
        vow.expected = expected;
      }
    }
  }
}
