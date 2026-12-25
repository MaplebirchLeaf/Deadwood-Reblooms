import type Company from './Company';

type Clue = 'bank' | 'salon' | 'freight' | 'paper' | 'road' | 'bailey' | 'incense' | 'equipment' | 'driver';

export interface CompanyAscensionState {
  clues: Clue[];
  prepared_day: number;
  proposed: boolean;
  accepted: boolean;
  ascended: boolean;
  recognized: boolean;
}

export default class CompanyAscension {
  public constructor(private readonly company: Company) {}

  public preInit(): void {
    const core = this.company.finance.core;
    const { stress_per_hour, fatigue_per_hour } = this.company.terms.ascension;
    core.dynamic.Time.add('onAfter', ':deadwood-reblooms-ascension-recovery', {
      cond: ({ passed }) => this.active && (passed ?? 0) > 0,
      action: ({ passed }) => {
        const hours = passed! / TimeConstants.secondsPerHour;
        window.statChange.stress(-V.stressmax * stress_per_hour * hours, 1);
        window.statChange.tiredness(-C.tiredness.max * fatigue_per_hour * hours, 'pass');
      }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-debug-ritual-exit', {
      forceExit: true,
      cond: () => this.company.finance.debug.inRitual,
      output: 'deadwood-reblooms-debug-ritual-exit',
      extra: { passage: ['Skyscraper Ascend 3'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-fall', {
      cond: () => V.Finance.company.ascension.accepted && !V.replayScene && !V.statFreeze,
      action: () => this.withdraw(),
      extra: { passage: ['Skyscraper Fall'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-awakening', {
      cond: () => !!V.Finance?.company && !this.active && this.company.avery.ceremony && V.fake_artefact !== 'Avery',
      action: () => {
        // 原版随即调用 gwylanNobody，未造访森林商店时也需要格威岚的计时器。
        if (!V.gwylan) core.SugarCube.Wikifier.wikifyEval('<<initnpc "Gwylan">>');
        T.deadwood_reblooms_ascension = V.Finance.company.ascension.accepted;
      },
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('append', ':deadwood-reblooms-ascension-grant', {
      cond: () => !!V.Finance?.company && !this.active && this.canAwaken,
      action: () => {
        V.Finance.company.ascension.ascended = true;
      },
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-recognition', {
      cond: () => !!V.Finance?.company && this.active && !V.Finance.company.ascension.recognized && V.avery_fate === 'ascended',
      action: () => {
        V.Finance.company.ascension.recognized = true;
      },
      output: 'deadwood-reblooms-ascension-recognition',
      extra: { passage: ['Skyscraper Ascend 2'] }
    });
  }

  public get active(): boolean {
    return V.Finance?.company?.ascension?.ascended === true && !V.alternateCharacter && !V.frozenValues && !V.statFreeze && !V.replayScene;
  }

  public get canRebuke(): boolean {
    // 原版机械也可用 tentacle、tendril，生成时另设 banishDisable。
    return this.active && V.combat === 1 && !V.possessed && !V.banishDisable && V.tentacles?.active > 0 && ['tentacle', 'tendril'].includes(V.tentacles[0].type);
  }

  public discover(clue: Clue): boolean {
    if (V.alternateCharacter || V.replayScene || V.statFreeze || V.frozenValues || V.Finance.company.ascension.clues.includes(clue)) return false;
    V.Finance.company.ascension.clues.push(clue);
    return true;
  }

  public get missing(): Clue[] {
    const groups: Clue[][] = [
      ['road', 'bailey'],
      ['paper', 'incense', 'equipment'],
      ['bank', 'salon', 'freight', 'driver']
    ];
    return groups.filter(group => !group.some(clue => V.Finance.company.ascension.clues.includes(clue))).map(group => group[0]);
  }

  public get backing(): boolean {
    const { board, executive, shareholders } = this.company;
    return executive && board.candidate.factories >= 3 && shareholders.controller && shareholders.terms.tower_stages.every(stage => V.Finance.company.shareholders.funded_stages.includes(stage.stage));
  }

  public get steady(): boolean {
    return V.willpower >= V.willpowermax * 0.75;
  }

  public get canPrepare(): boolean {
    const { company } = V.Finance;
    const avery = this.company.avery;
    return avery.available && avery.project && this.backing && company.avery.papers_read && company.avery.site_visited && company.avery.invited && company.ascension.prepared_day < 0;
  }

  public get canPropose(): boolean {
    const { ascension } = V.Finance.company;
    return (
      this.company.avery.ceremony && this.backing && (this.company.finance.debug.inRitual || (ascension.prepared_day >= 0 && Math.floor(Time.days) > ascension.prepared_day)) && !ascension.proposed
    );
  }

  public get negotiation(): boolean {
    return this.company.avery.ceremony && V.Finance.company.ascension.proposed && !V.Finance.company.ascension.accepted && V.NPCList?.[1]?.fullDescription === 'Remy';
  }

  public get canAwaken(): boolean {
    return !!T.deadwood_reblooms_ascension && !V.replayScene && !V.statFreeze && !V.frozenValues && V.avery_fate === 'ascended' && V.fake_artefact !== 'Avery';
  }

  public prepare(): boolean {
    if (!this.canPrepare) return false;
    V.Finance.company.ascension.prepared_day = Math.floor(Time.days);
    return true;
  }

  public propose(): boolean {
    if (!this.canPropose) return false;
    V.Finance.company.ascension.proposed = true;
    return true;
  }

  public accept(): boolean {
    if (!this.negotiation || !this.backing || !this.steady) return false;
    V.Finance.company.ascension.accepted = true;
    return true;
  }

  public withdraw(): void {
    if (this.active || V.replayScene || V.statFreeze || V.frozenValues) return;
    V.Finance.company.ascension.proposed = false;
    V.Finance.company.ascension.accepted = false;
  }
}
