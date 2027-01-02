export default class Rent {
  // 贝利先抵扣押金，再由付款人补足余款。金额单位为便士。
  public static bill() {
    const { amount, extraForChildren } = V.bailey.rent;
    const tax = V.bailey.mod.brat.points * Math.floor(amount / 10);
    const loan = setup.hbsc.loanRentSurcharge();
    const total = amount + (extraForChildren || 0) + tax + loan;
    const deposit = Math.min(total, Math.max(0, V.baileyDeposit || 0));
    return { total, deposit, loan, balance: total - deposit };
  }

  public static register(core: typeof maplebirch): void {
    const { locationPassage, widgetPassage } = core.tool.zone;
    const lease = core.get('DeadwoodReblooms')!.rent;
    const finance = core.get('Finance');
    const romance = core.get('Romance');
    if (!finance && !romance && !core.get('LifeSimulation')) return;
    Object.defineProperty(lease, 'bill', { configurable: true, get: Rent.bill });
    if (!core.get('LifeSimulation')) Object.defineProperty(lease, 'arrears', { configurable: true, value: 0 });
    if (finance || romance) {
      // DoLX 自立后保留合租标记，但 rentmod 已经只收一人份。
      const weekly = Object.getOwnPropertyDescriptor(lease, 'weeklyRent')!.get!;
      Object.defineProperty(lease, 'weeklyRent', {
        configurable: true,
        get: () => (V.robin.rent.pcPaysForRobin && V.robinStand?.selfSufficient === 1 ? Math.max(0, V.bailey.rent.amount - lease.arrears) : weekly.call(lease))
      });
      const settle = lease.settle.bind(lease);
      lease.settle = () => {
        settle();
        if (lease.robinFree && V.robinStand) Object.assign(V.robinStand, { owed: 0, missedWeeks: 0, fellBehind: 0 });
      };
      // 沿用各场景的出现时段，买断、逐出和艾弗里正常代付期间都不触发催租。
      core.tool.inject({
        locationPassage: {
          Orphanage: [
            {
              src: '<<elseif $bailey.rent.daysUntilDue lte -21 and !$bailey.rent.confiscation>>',
              to: '<<elseif isRentDue() and $bailey.rent.daysUntilDue lte -21 and !$bailey.rent.confiscation>>',
              expected: 1
            },
            { src: '<<elseif $bailey.rent.daysUntilDue lte 0>>', to: '<<elseif isRentDue()>>', expected: 1 }
          ],
          Flats: [{ srcmatchgroup: /\$bailey\.rent\.daysUntilDue lte 0/g, to: 'isRentDue()', expected: 3 }]
        },
        widgetPassage: {
          'Poppy Widgets': [{ src: '!!(_rentOverdue and _notYetToday and _rentDue gt 0)', to: '!!(_rentOverdue and _notYetToday and _rentDue gt 0 and isRentDue())', expected: 1 }],
          'Bailey Office Options Widget': [{ src: '$bailey.rent.daysUntilDue lte 0 and $bailey.mod.office.seducedThisCycle', to: 'isRentDue() and $bailey.mod.office.seducedThisCycle', expected: 1 }],
          'Widgets Dance Audience': [{ srcmatchgroup: /\$bailey\.rent\.daysUntilDue lte 0/g, to: 'isRentDue()', expected: 2 }],
          'Widgets Fishing': [
            {
              src: '$bailey.rent.daysUntilDue lte 0 and $money lt $bailey.rent.amount + ($bailey.rent.extraForChildren ?? 0) + $bailey.mod.brat.tax',
              to: 'isRentDue() and setup.inflation.rentPayable() lt maplebirch.get("DeadwoodReblooms").rent.bill.balance',
              expected: 1
            }
          ],
          'Widgets Events Street': [{ src: '$bailey.rent.daysUntilDue lte 0 and !$weekly.bailey.mod.street', to: 'isRentDue() and !$weekly.bailey.mod.street', expected: 1 }],
          'Robin Independent Widgets': [
            { srcmatchgroup: /<<if \$bailey\.rent\.daysUntilDue lte 0>>/g, to: '<<if isRentDue()>>', expected: 2 },
            {
              src: '<<set $_quietPool to ["regular", "till", "child", "future"]>>',
              // 双装已移除第二套升级，别再攒钱买那套设备。开店、免租和欠租时也跳过不合时宜的计划。
              to: romance
                ? '<<set $_quietPool to ["regular", "child", "future"]>><<if $Romance.robin.shop or maplebirch.get("DeadwoodReblooms").rent.robinFree or maplebirch.get("Romance").robin.rent.debt gt 0>><<run $_quietPool.delete("future")>><</if>>'
                : '$&<<if maplebirch.get("DeadwoodReblooms").rent.robinFree>><<run $_quietPool.delete("future")>><</if>>',
              expected: 1
            },
            {
              srcmatchgroup: /<<(?:if|elseif) (?=\$robinStand\.(?:fellBehind is 1|selfSufficient is 1 and \$robinStand\.owed gt 0))/g,
              applyafter: '!maplebirch.get("DeadwoodReblooms").rent.robinFree and ',
              expected: 2
            },
            {
              src: '<<if $robinStand.selfSufficient isnot 1 and !$robin.rent.pcPaysForRobin>>',
              to: '<<if maplebirch.get("DeadwoodReblooms").rent.robinPays and $robinStand.selfSufficient isnot 1>>',
              expected: 1
            }
          ],
          'Widgets Robin': [
            {
              src: '<<if !$robin.rent.pcPaysForRobin and Memories.Robin.has("pcKnowsRobinPaysBailey") and $money gte 100>>',
              to: '<<if maplebirch.get("DeadwoodReblooms").rent.robinPays and Memories.Robin.has("pcKnowsRobinPaysBailey") and $money gte 100>>',
              expected: 1
            }
          ]
        }
      });
    }
    if (core.get('LifeSimulation')) {
      core.tool.inject({
        locationPassage: {
          'Flats Poppy Bailey Refuse': [{ src: '<<set $bailey.rent.unpaidRentMoneyLifetime += _rentDue>>', applyafter: '<<run maplebirch.get("LifeSimulation").rent.miss()>>', expected: 1 }]
        }
      });
    }
    core.tool.macro.wrap('baileyOfferSettleRent', next => {
      if (lease.pcFree || V.bailey.rent.daysUntilDue > 0 || setup.inflation.rentPayable() < Rent.bill().balance) return;
      const result = next();
      if (T.offerRentPaid) {
        V.bailey.rent.daysUntilDue = 7;
        if (core.get('LifeSimulation')) V.LifeSimulation.bailey_rent_debt = 0;
      }
      return result;
    });
    core.tool.defineS('deadwood-reblooms-rent-quote', () => {
      const bill = Rent.bill();
      T.rentTotal = bill.total;
      T.rentBalance = bill.balance;
    });
    // rentpay 只向 HBSC 申请押金抵扣后的差额。五处入口的原始 _rentTotal 所含附加费不同。
    for (const title of ['Autism Rent Due Options', 'Autism Rent Robin Options', 'Temple', 'Farm Cottage Bailey', 'Flats Poppy Bailey']) {
      core.tool.inject({
        locationPassage: {
          [title]: [
            {
              srcmatch: /<<if \(\$baileyDeposit or 0\) gte (?:_rentTotal|\(_rentTotal \+ \$bailey\.mod\.brat\.tax\)) or setup\.hbsc\.canAutoPay\("bailey", _rentTotal\)>>/,
              to: '<<deadwood-reblooms-rent-quote>><<if _rentBalance lte 0 or setup.hbsc.canAutoPay("bailey", _rentBalance)>>',
              expected: 1
            },
            { src: 'setup.hbsc.cancelIfShort("bailey", _rentTotal)', to: 'setup.hbsc.cancelIfShort("bailey", _rentBalance)', expected: 1 }
          ]
        }
      });
    }
    // 午夜和波比代付都绕过 rentpay。只在确实付清后清账。
    core.tool.defineS('deadwood-reblooms-rent-settle', (payer: string) => {
      const { deposit, balance, loan } = Rent.bill();
      if (payer === 'deposit' && balance > 0) return;
      V.baileyDeposit = (V.baileyDeposit || 0) - deposit;
      if (loan) setup.hbsc.collectLoanFromRent(loan);
      setup.inflation.advanceRentPressure();
      V.bailey.mod.brat = { points: 0, reasons: [], tax: 0 };
      if (V.bailey.rent.confiscation) (window as typeof window & { baileyConfiscationRestore(): void }).baileyConfiscationRestore();
      if (core.get('LifeSimulation')) V.LifeSimulation.bailey_rent_debt = 0;
      if (payer === 'poppy') {
        T.rentOwed = balance;
        return;
      }
      // 波比的原段落已重算下期租金。午夜只递增期数，须先按 rentpay 的涨租表重置基数。
      V.bailey.rent.amount = [10000, 30000, 50000, 70000, 100000, 150000, 200000][Math.clamp(V.bailey.rent.timesRaised, 1, 6)];
      core.SugarCube.Wikifier.wikifyEval('<<rentmod>>');
      V.rentLastPaidVia = 'deposit';
      V.bailey.fights.pcWinsSinceLastPaid = 0;
      V.bailey.rent.safehouseRefusals = 0;
      V.bailey.rent.paymentsInARow = (V.bailey.rent.paymentsInARow || 0) + 1;
      delete V.bailey.rent.timesPcRefusedBaileyAtFarm;
    });
    // 其余入口已经使用 DoLX 的支付能力。替换掉枯木的原版检查，保留未启用金融时的押金与 HBSC。
    if (finance) {
      for (const group of [locationPassage, widgetPassage]) {
        for (const [title, rules] of Object.entries(group)) {
          const rent = rules.find(rule => rule.to?.includes('$Finance.bank.bailey_knows_account') && rule.to.includes('$bailey.rent.amount'));
          if (rent) group[title] = rules.filter(rule => rule !== rent);
        }
      }
    }
    const payable = '<<if setup.inflation.rentPayable() gte maplebirch.get("DeadwoodReblooms").rent.bill.balance>>';
    const cashCheck = () => ({
      srcmatchgroup: /<<if \$money gte \$bailey\.rent\.amount \+ \(\$bailey\.rent\.extraForChildren or 0\)(?: \+ \$bailey\.mod\.brat\.tax)?>>/g,
      to: payable,
      expected: 2
    });
    const poppyPay = (expected: number) => ({
      srcmatchgroup: /<<link \[\[[^\n|]+\|Flats Poppy Bailey Pay\]\]>><<\/link>>\s*<br>/g,
      to: payable + '$&<</if>>',
      expected
    });
    core.tool.inject({
      widgetPassage: {
        'Widgets Rent': [cashCheck()],
        'Farm Widgets': [{ src: '<<if $money gte _rentTotal>>', to: payable, expected: 1 }],
        'Widgets Robin': [
          // 预交上限的第一周用实际账单，其余周仍按 DoLX 的涨租表估算。
          { src: '<<set _rentstage to $bailey.rent.timesRaised - 1>>', to: '<<set _rentstage to $bailey.rent.timesRaised>>', expected: 1 },
          { src: '<<set _baileyDepositMax to 0>>', to: '<<set _baileyDepositMax to maplebirch.get("DeadwoodReblooms").rent.bill.total>>', expected: 1 },
          { src: '<<for _i to 1; _i <= $depositMax; _i++>>', to: '<<for _i to 2; _i <= $depositMax; _i++>>', expected: 1 },
          // 手续费按便士四舍五入。确认页、额度判断和扣款读同一金额。
          { srcmatchgroup: /\(_depositAmount \/ 100\) \* \$depositWithdrawalFee/g, to: 'Math.round(_depositAmount * $depositWithdrawalFee / 100)', expected: 3 },
          { src: '<<set $baileyDeposit -= _depositAmount>>', to: '<<set $baileyDeposit -= _depositAmount + Math.round(_depositAmount * $depositWithdrawalFee / 100)>>', expected: 1 }
        ]
      },
      locationPassage: {
        'Temple Prayer': [cashCheck()],
        "Bailey's Office": [{ src: '<<if $money gt 0 or $baileyDeposit gt 0>>', to: '<<if ($money gt 0 and !maplebirch.get("DeadwoodReblooms").rent.pcFree) or $baileyDeposit gt 0>>', expected: 1 }],
        'Bailey Deposit': [
          { src: '<div id="depositExit">', applyafter: '<<if $money gt 0 and !maplebirch.get("DeadwoodReblooms").rent.pcFree>>', expected: 1 },
          { srcmatch: /<<link "[^"\n]+">>\s*<<set _depositAmount = Math\.max/, applybefore: '<</if>><<if $baileyDeposit gt 0>>', expected: 1 },
          { srcmatch: /<<\/link>>\s*<\/div>/, to: '<</link>><</if>></div>', expected: 1 },
          { srcmatchgroup: /_depositAmount \* 100/g, to: 'Math.round(_depositAmount * 100)', expected: 2 }
        ],
        'Flats Poppy Bailey': [poppyPay(3)],
        'Flats Poppy Bailey Plead': [
          { src: '<<set _rentOwed to ($bailey.rent.amount + ($bailey.rent.extraForChildren or 0))>>', to: '<<deadwood-reblooms-rent-settle "poppy">>', expected: 1 },
          poppyPay(1)
        ]
      }
    });

    if (!finance) return;
    // 自立后的欠款按实际差额计算，不足一周也要计入买断报价。
    const { orphanage } = finance;
    Object.defineProperty(orphanage, 'offers', {
      configurable: true,
      get() {
        const offers: typeof orphanage.offers = Reflect.get(Object.getPrototypeOf(orphanage), 'offers', orphanage);
        if (V.robinStand?.selfSufficient !== 1 || lease.robinFree) return offers;
        const debt = Math.round((V.robinStand.owed || 0) * 100);
        for (const offer of offers) {
          if (offer.id === 'pc') continue;
          offer.arrears += debt;
          offer.total += debt;
          offer.payable &&= offer.total <= finance.spendingMoney;
        }
        return offers;
      }
    });
    // 只预提押金抵扣后的差额。足额的 HBSC 自动转账仍由 rentpay 优先处理。
    const withdraw = finance.prepareBaileyRent.bind(finance);
    const prepare = (due: number) => {
      if (due > 0 && setup.inflation.rentPayable() >= due) withdraw(Math.min(due, V.Finance.bank.balance));
    };
    finance.prepareBaileyRent = () => {
      const { balance } = Rent.bill();
      if (balance > 0 && !setup.hbsc.canAutoPay('bailey', balance)) prepare(balance);
    };
    core.tool.defineS('deadwood-reblooms-rent-balance', prepare);
    core.tool.inject({
      widgetPassage: {
        'Bailey Brat Tax': [
          { src: '<<set _offerCashBefore to $money>>', applybefore: '<<deadwood-reblooms-rent-balance _offerCashDue>>', expected: 1 },
          { src: '<<if $money lt _offerCashDue>>', to: '<<if $money lt _offerCashDue and setup.inflation.rentPayable() gte _offerCashDue>>', expected: 1 }
        ]
      }
    });
  }
}
