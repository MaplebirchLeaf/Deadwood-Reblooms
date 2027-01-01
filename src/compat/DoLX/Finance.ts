const payment = 'maplebirch.get("Finance").payment.canPay';
const medical = 'maplebirch.get("Finance").medical';

export default class Finance {
  public static register(core: typeof maplebirch): void {
    const { locationPassage, widgetPassage } = core.tool.zone;
    const library = locationPassage['School Library'].find(rule => rule.applybefore?.includes('school-donation-slide'));
    if (library) library.srcmatch = /<<else>>\s*<<if \$pleasure gte \$pleasuremax>>/;
    const finance = core.get('Finance')!;
    // 两家银行各自计息。通胀看存款和证券账户的现金，收租只能动用贝利知道的活期款。
    core.tool.onInit(() => {
      const inflation = setup.inflation;
      const payable = inflation.rentPayable.bind(inflation);
      const wealth = inflation.totalWealth.bind(inflation);
      const visible = inflation.baileyWealth.bind(inflation);
      // DoLX 的财富上限事件只会收走原有资产。枯木账户若单独超过上限，返回时会无限重进。
      const parodyDue = inflation.moneyParodyDue.bind(inflation);
      inflation.moneyParodyDue = (dest: string) => wealth() > inflation.PARODY_WEALTH && parodyDue(dest);
      // 厂房专款不进个人账户。普通贷款、质押贷款和信用卡预借不能凭空增加身家。
      const debt = () => {
        const { bank, collection } = V.Finance;
        const advance = collection.advance?.source === 'bailey' ? finance.terms.advance.bailey.principal : 0;
        return (bank.factory_funding ? 0 : bank.loan_debt) + bank.credit_debt + collection.amount + advance;
      };
      inflation.totalWealth = () => wealth() + (V.Finance ? V.Finance.bank.balance + V.Finance.brokerage.cash - debt() : 0);
      inflation.baileyWealth = () => {
        const amount = visible();
        if (!V.Finance) return amount;
        const { bank } = V.Finance;
        const net = bank.balance - debt();
        return amount + (bank.bailey_knows_account ? net : Math.min(0, net));
      };
      inflation.rentPayable = () => payable() + (V.Finance?.bank.bailey_knows_account ? V.Finance.bank.balance : 0);
    });
    core.tool.macro.after('deadwood-reblooms-finance-statistics', function () {
      if (!V.hbsc?.account?.level && !V.hbsc?.loan?.owed) return;
      new core.SugarCube.Wikifier(
        this.output,
        `<<nobr>>
    <<deadwood-reblooms-card 'HBSC' 'HBSC'>>
      <div class="deadwood-reblooms-finance-summary">
        <span><<lanSwitch 'Savings' '活期存款'>></span><span><<deadwood-reblooms-finance-money \`setup.inflation.liquidBankFunds()\`>></span>
        <span><<lanSwitch 'Fixed-term principal' '定期本金'>></span><span><<deadwood-reblooms-finance-money \`setup.inflation.bankFunds() - setup.inflation.liquidBankFunds()\`>></span>
        <span><<lanSwitch 'Last monthly interest' '上次活期结息'>></span><span><<deadwood-reblooms-finance-money \`$hbsc.lastSavingsInterest or 0\`>></span>
        <span><<lanSwitch 'Loan balance with interest' '贷款剩余本息'>></span><span><<deadwood-reblooms-finance-money \`$hbsc.loan?.owed or 0\`>></span>
        <span><<lanSwitch 'Collected with rent' '随房租代扣'>></span><span><<deadwood-reblooms-finance-money \`setup.hbsc.loanRentSurcharge()\`>></span>
      </div>
    <</deadwood-reblooms-card>><</nobr>>`
      );
    });
    // 商店用原价询问枯木逢春。Payment 已经计算 spendPrice，传入标价会二次计通胀。
    const prices: Record<string, string> = {
      'Tailor Shop': 'tailor',
      Spa: 'spa',
      'Pet Shop': 'petShop',
      'Pet Shop Treats': 'petShop',
      'Pub Music': 'pub',
      Pub: 'pub',
      'Widgets Clothing': 'clothes'
    };
    for (const group of [locationPassage, widgetPassage]) {
      for (const [title, rules] of Object.entries(group)) {
        if (!rules.some(rule => rule.to?.includes(payment))) continue;
        const passage = core.modUtils.getPassageData(title)?.content ?? '';
        if (!passage.includes('setup.inflation') && title !== 'Pharmacy Lenses') continue;
        group[title] = rules.filter(rule => {
          if (!rule.to?.includes(payment)) return true;
          // 化妆品店等场景中，只有部分消费改用了 DoLX 标价。
          if (rule.src && passage.includes(rule.src)) return true;
          if (rule.srcmatchgroup && passage.search(rule.srcmatchgroup) >= 0) return true;
          return false;
        });
        const source = prices[title];
        if (source) {
          const cost = title === 'Tailor Shop' ? '\\$tailor_cost' : title === 'Pub' ? '1000|2000' : '[$\\w.]+';
          const price = new RegExp('\\$money gte \\(setup\\.inflation \\? setup\\.inflation\\.(?:price|spendPrice)\\((' + cost + ')(?:, "' + source + '")?\\) : \\1\\)', 'g');
          group[title].push({ srcmatchgroup: price, to: payment + '($1, "' + source + '")' });
        }
      }
    }
    locationPassage['Hospital Parasite'] = locationPassage['Hospital Parasite'].filter(rule => !rule.to?.includes(medical) && rule.to !== '<<deadwood-reblooms-hospital-private-link>>');
    core.tool.inject({
      locationPassage: {
        'Tailor Shop': [{ src: '$money lt (setup.inflation ? setup.inflation.spendPrice($tailor_cost, "tailor") : $tailor_cost)', to: '!' + payment + '($tailor_cost, "tailor")', expected: 1 }],
        'Shopping Centre': [{ srcmatchgroup: /setup\.inflation\.canAfford\((5000|10000|1000|200000)\)/g, to: payment + '($1, "shopping")', expected: 4 }],
        'Hospital Parasite': [
          { srcmatchgroup: /<<printprice 25000>>/g, to: '<<printprice `' + medical + '.fee`>>', expected: 4 },
          { srcmatchgroup: /setup\.inflation\.canAfford\(25000, "hospitalParasiteRemoval"\)/g, to: medical + '.canAfford(' + medical + '.fee)', expected: 2 },
          { srcmatchgroup: /<<money -25000 "hospitalParasiteRemoval">>/g, to: '<<run ' + medical + '.pay()>>', expected: 2 }
        ]
      }
    });
  }
}
