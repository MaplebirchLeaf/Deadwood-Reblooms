import type Company from './Company';
import Reign, { type ReignState } from './Reign';

type Clue = 'bank' | 'salon' | 'freight' | 'paper' | 'road' | 'bailey' | 'incense' | 'equipment' | 'driver';

export interface CompanyAscensionState {
  clues: Clue[];
  jordan_account: '' | 'drafted' | 'recorded' | 'sealed' | 'shared';
  reign: ReignState;
  prepared_day: number;
  stage: 'idle' | 'proposed' | 'accepted' | 'ascended' | 'recognized';
  pulse: 'alone' | 'both' | 'refused' | null;
}

export default class CompanyAscension {
  public readonly reign: Reign;

  public constructor(private readonly company: Company) {
    this.reign = new Reign(company);
  }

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
      cond: () => V.Finance.company.ascension.stage === 'accepted' && !V.replayScene && !V.statFreeze,
      action: () => this.withdraw(),
      extra: { passage: ['Skyscraper Fall'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-gwylan', {
      cond: () => !V.gwylan && this.company.avery.ceremony && V.fake_artefact !== 'Avery',
      action: () => core.SugarCube.Wikifier.wikifyEval('<<initnpc "Gwylan">>'),
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('append', ':deadwood-reblooms-ascension-grant', {
      cond: () => this.canAwaken,
      action: () => {
        V.Finance.company.ascension.stage = 'ascended';
      },
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-recognition', {
      cond: () => this.active && V.Finance.company.ascension.stage === 'ascended' && V.avery_fate === 'ascended',
      forceExit: () => !V.Finance.company.ascension.pulse,
      output: 'deadwood-reblooms-ascension-recognition',
      extra: { passage: ['Skyscraper Ascend 2'] }
    });
  }

  public get awakened(): boolean {
    const stage = V.Finance?.company?.ascension?.stage;
    return stage === 'ascended' || stage === 'recognized';
  }

  public get active(): boolean {
    return this.awakened && !V.alternateCharacter && !V.frozenValues && !V.statFreeze && !V.replayScene;
  }

  public get pulse(): CompanyAscensionState['pulse'] {
    return this.active && V.avery_fate === 'ascended' && V.Finance.company.ascension.stage === 'recognized' ? V.Finance.company.ascension.pulse : null;
  }

  public get canRebuke(): boolean {
    // 原版机械也可用 tentacle、tendril，生成时另设 banishDisable。
    return this.active && V.combat === 1 && !V.possessed && !V.banishDisable && V.tentacles?.active > 0 && ['tentacle', 'tendril'].includes(V.tentacles[0].type);
  }

  public discover(clue: Clue): boolean {
    // 散场后只从办公室追查旧事，日常事件不再补发开幕前的线索。
    if (V.avery_fate && this.company.finance.core.passage.title !== 'Deadwood Reblooms Company Office') return false;
    if (V.alternateCharacter || V.replayScene || V.statFreeze || V.frozenValues || V.Finance.company.ascension.clues.includes(clue)) return false;
    V.Finance.company.ascension.clues.push(clue);
    if (clue === 'freight') this.draft();
    if (!this.company.finance.debug.inRitual && !this.missing.length) this.company.finance.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Follow the Money');
    return true;
  }

  public draft(): void {
    const { ascension, avery } = V.Finance.company;
    if (ascension.jordan_account || !this.company.finance.core.get('Temple') || V.statFreeze || V.replayScene || V.frozenValues) return;
    if (ascension.clues.includes('freight') || (avery.papers_read && ['monk', 'priest'].includes(V.temple_rank))) ascension.jordan_account = 'drafted';
  }

  public get testimony(): boolean {
    return !!this.company.finance.core.get('Temple') && ['recorded', 'sealed'].includes(V.Finance.company.ascension.jordan_account);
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

  public get resolve(): number {
    return V.Finance.company.ascension.jordan_account === 'shared' ? 60 : 75;
  }

  public get steady(): boolean {
    return V.willpower >= (V.willpowermax * this.resolve) / 100;
  }

  public get canPrepare(): boolean {
    const { company } = V.Finance;
    const avery = this.company.avery;
    return avery.available && avery.project && this.backing && company.avery.papers_read && company.avery.site_visited && company.avery.invited && company.ascension.prepared_day < 0;
  }

  public get canPropose(): boolean {
    const { ascension } = V.Finance.company;
    return (
      this.company.avery.ceremony &&
      this.backing &&
      (this.company.finance.debug.inRitual || (ascension.prepared_day >= 0 && Math.floor(Time.days) > ascension.prepared_day)) &&
      ascension.stage === 'idle'
    );
  }

  public get negotiation(): boolean {
    return this.company.avery.ceremony && V.Finance.company.ascension.stage === 'proposed' && V.NPCList?.[1]?.fullDescription === 'Remy';
  }

  public get canAwaken(): boolean {
    const state = V.Finance?.company.ascension;
    return state?.stage === 'accepted' && !V.alternateCharacter && !V.replayScene && !V.statFreeze && !V.frozenValues && V.avery_fate === 'ascended' && V.fake_artefact !== 'Avery';
  }

  public prepare(): boolean {
    if (!this.canPrepare) return false;
    V.Finance.company.ascension.prepared_day = Math.floor(Time.days);
    return true;
  }

  public propose(): boolean {
    if (!this.canPropose) return false;
    V.Finance.company.ascension.stage = 'proposed';
    return true;
  }

  public accept(): boolean {
    if (!this.negotiation || !this.backing || !this.steady) return false;
    V.Finance.company.ascension.stage = 'accepted';
    return true;
  }

  public withdraw(): void {
    if (this.awakened || V.replayScene || V.statFreeze || V.frozenValues) return;
    V.Finance.company.ascension.stage = 'idle';
  }
}
