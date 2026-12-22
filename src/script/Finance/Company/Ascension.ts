export default function CompanyAscension(maplebirch: typeof window.maplebirch): void {
  const { ascension, terms } = maplebirch.get('Finance')!.company;
  const { macro } = maplebirch.tool;

  // 原版技能和敌方行动会直接改写性奋值。畸变体嵌套调用普通战斗，按最外层结算一次。
  let resolving = false;
  for (const widget of ['effectsman', 'man', 'beast', 'combatstate', 'effectsabomination', 'abomination', 'enemyarousal', 'submission', 'meek']) {
    macro.wrap(
      widget,
      next => {
        if (resolving || !ascension.active || V.combat !== 1 || V.enemytype === 'tentacles') return next();
        const before = V.enemyarousal;
        resolving = true;
        try {
          const result = next();
          if (V.enemyarousal > before) V.enemyarousal += (V.enemyarousal - before) * terms.ascension.arousal_bonus;
          return result;
        } finally {
          resolving = false;
        }
      },
      ':storyinit'
    );
  }

  // 畸变体的普通动作和触手动作共用同一个选项。
  maplebirch.combat.actions.reg({
    id: 'deadwood-reblooms-auriga-rebuke',
    actionType: 'mouthaction',
    combatType: ['Default', 'Tentacle'],
    cond: () => ascension.canRebuke,
    display: () => lanSwitch('Rebuke', '呵斥'),
    value: () => 'DeadwoodRebloomsRebuke',
    color: 'purple',
    order: 1,
    effect: '<<deadwood-reblooms-auriga-rebuke>>'
  });

  // 纯触手战在口部空闲时省略该栏，使用原版控件补回。
  for (const widget of ['generateActionsTentacle', 'generateActionsVorentacles']) {
    macro.after(
      widget,
      function () {
        if (!ascension.canRebuke || V.mouthstate !== 0 || this.output.querySelector('#mouthaction')) return;
        $(this.output).find('#listContainer').wiki('<<deadwood-reblooms-auriga-actions>>');
      },
      ':storyinit'
    );
  }

  // 只替换本回合的触手行动，保留原版体力消耗、退场与胜负判定。
  macro.wrap(
    'tentacleadv',
    function (next) {
      if (!T.deadwood_reblooms_rebuke || T.tentacle.tentaclehealth <= 0 || T.tentacle.shaft === 'finished') return next();
      $(this.output).wiki('<<tentacleadvdisable _tentacle>>');
    },
    ':storyinit'
  );

  maplebirch.tool.inject({
    locationPassage: {
      'Skyscraper Party 13': [
        {
          srcmatch: /<<link \[\[[^\]\n]+\|Skyscraper Party 14\]\]>><<\/link>>/,
          to: `<<if maplebirch.get('Finance').company.ascension.negotiation>><<deadwood-reblooms-ascension-offering>><<else>>$&<</if>>`,
          expected: 1
        }
      ]
    }
  });

  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-ascension-dream', passage: 'Skyscraper Dream 4' },
    { widget: 'deadwood-reblooms-ascension-awakening', passage: 'Skyscraper Ascend' }
  );
}
