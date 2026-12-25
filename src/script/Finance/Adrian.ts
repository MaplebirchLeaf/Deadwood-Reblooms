export default function Adrian(maplebirch: typeof window.maplebirch): void {
  maplebirch.npc.add(
    {
      nam: 'Adrian',
      fullDescription: 'Adrian',
      adult: 1,
      teen: 0,
      age: 28,
      title: 'bank sales adviser',
      description: 'bank sales adviser',
      hairColour: 'brown',
      eyeColour: 'grey',
      hair_side_type: 'sleek',
      hair_fringe_type: 'thin flaps',
      hair_sides_length: 200,
      hair_fringe_length: 200
    },
    {
      important: true,
      love: { maxValue: 100 },
      lust: { maxValue: 100 },
      rage: { name: 'Unease', maxValue: 30, activeIcon: 'img/ui/sym-unease.png', inactiveIcon: 'img/ui/sym-unease-empty.png' },
      memories: ['date', 'discussedAccount', 'discussedHome'],
      loveInterest: true
    },
    {
      Adrian: { EN: 'Adrian', CN: '阿德里安' },
      Unease: { EN: 'Unease', CN: '顾虑' },
      'bank sales adviser': { EN: 'bank sales adviser', CN: '银行销售专员' },
      'senior bank adviser': { EN: 'senior adviser', CN: '资深客户顾问' },
      'bank manager': { EN: 'bank manager', CN: '银行经理' }
    }
  );

  // 原版 npcincr 只接受白名单内的角色。同住与约会都沿用该宏的情人节倍率。
  maplebirch.tool.wrap(
    'npcincr',
    function (next) {
      const [name, stat, amount] = this.args;
      if (name !== 'Adrian' || (stat !== 'love' && stat !== 'lust')) return next();
      const npc = C.npc.Adrian;
      npc[stat] = Math.clamp(npc[stat] + amount * (V.valentines && Time.monthDay === 14 ? 2 : 1), 0, 100);
    },
    ':storyinit'
  );

  maplebirch.tool.addTo('NPCinit', 'deadwood-reblooms-adrian-introduction');

  maplebirch.npc.Schedule.set('Adrian', schedule => {
    schedule.at(0, 'adrian_home'); // 倒钩街的出租公寓，同住后改去玩家家中。
    schedule.when(
      date => date.weekDay >= 2 && date.weekDay <= 6 && date.hour >= 9 && date.hour < 17,
      date => {
        if (date.hour === 11) return 'financial_centre_property';
        if (date.hour === 12) return 'financial_centre_break';
        if (date.hour === 14) return 'financial_centre_insurance';
        if (date.hour === 15) return 'financial_centre_securities';
        return 'financial_centre';
      }
    );
    schedule.when(() => !!maplebirch.get('Finance')!.realEstate.residents.address('Adrian'), 'deadwood_reblooms_home');
  });

  // 银行统一核查逾期，并采用当前可用的最优惠利率。
  maplebirch.get('Finance')!.bank.loan.discount = () => (V.Finance.adrian.career === 5 ? 0.1 : 0);
}
