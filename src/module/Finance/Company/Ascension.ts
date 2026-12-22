import { earn } from '../Achievements';
import type Company from './Company';

type Clue = 'bank' | 'salon' | 'freight' | 'paper' | 'road' | 'bailey' | 'incense';

export interface CompanyAscensionState {
  clues: Clue[];
  prepared_day: number;
  proposed: boolean;
  accepted: boolean;
  ascended: boolean;
  recognized: boolean;
  audience_day: number;
  audience: 'avery' | 'harper' | 'remy' | null;
  jordan_told: boolean;
  jordan_account: '' | 'recorded' | 'private';
}

export default class CompanyAscension {
  public constructor(private readonly company: Company) {}

  public preInit(): void {
    const core = this.company.finance.core;
    const { stress_per_hour, fatigue_per_hour } = this.company.terms.ascension;
    core.dynamic.Time.add('onAfter', ':deadwood-reblooms-ascension-recovery', {
      cond: ({ passed }) => this.active && !V.replayScene && !V.statFreeze && !V.frozenValues && (passed ?? 0) > 0,
      action: ({ passed }) => {
        const hours = passed! / TimeConstants.secondsPerHour;
        window.statChange.stress(-V.stressmax * stress_per_hour * hours, 1);
        window.statChange.tiredness(-C.tiredness.max * fatigue_per_hour * hours, 'pass');
      }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-terms', {
      forceExit: true,
      cond: () => !!V.Finance?.company && this.negotiation,
      output: 'deadwood-reblooms-ascension-terms-room',
      extra: { passage: ['Skyscraper Party 13'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-awakening', {
      cond: () => !!V.Finance?.company && this.state.accepted && !this.active && this.company.avery.ceremony && V.fake_artefact !== 'Avery',
      action: () => {
        T.deadwood_reblooms_ascension = true;
      },
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('append', ':deadwood-reblooms-ascension-grant', {
      cond: () => !!V.Finance?.company && !this.active && this.canAwaken,
      action: () => {
        this.state.ascended = true;
      },
      extra: { passage: ['Skyscraper Ascend'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-ascension-recognition', {
      cond: () => !!V.Finance?.company && this.active && !this.state.recognized && !V.replayScene && !V.statFreeze && !V.frozenValues && V.avery_fate === 'ascended',
      action: () => {
        this.state.recognized = true;
      },
      output: 'deadwood-reblooms-ascension-recognition',
      extra: { passage: ['Skyscraper Ascend 2'] }
    });
  }

  public get state(): CompanyAscensionState {
    return this.company.state.ascension;
  }

  public get active(): boolean {
    return V.Finance?.company?.ascension?.ascended === true;
  }

  public discover(clue: Clue): boolean {
    if (V.avery_fate || this.active || V.replayScene || V.statFreeze || V.frozenValues || this.state.clues.includes(clue)) return false;
    this.state.clues.push(clue);
    return true;
  }

  public get informed(): boolean {
    const { clues } = this.state;
    return (
      (clues.includes('road') || clues.includes('bailey')) && (clues.includes('incense') || clues.includes('paper')) && (clues.includes('salon') || clues.includes('bank') || clues.includes('freight'))
    );
  }

  public get backing(): boolean {
    const { board, executive, shareholders } = this.company;
    return executive && board.candidate.factories >= 3 && shareholders.controller && shareholders.terms.tower_stages.every(stage => shareholders.state.funded_stages.includes(stage.stage));
  }

  public get steady(): boolean {
    return V.willpower >= V.willpowermax * 0.75;
  }

  public get canPrepare(): boolean {
    const avery = this.company.avery;
    return avery.available && avery.project && this.backing && avery.state.papers_read && avery.state.site_visited && avery.state.invited && this.state.prepared_day < 0;
  }

  public get canPropose(): boolean {
    return this.company.avery.ceremony && this.backing && this.state.prepared_day >= 0 && Math.floor(Time.days) > this.state.prepared_day && !this.state.proposed;
  }

  public get negotiation(): boolean {
    return this.company.avery.ceremony && this.state.proposed && !this.state.accepted && V.NPCList?.[1]?.fullDescription === 'Remy';
  }

  public get canAwaken(): boolean {
    return !!T.deadwood_reblooms_ascension && this.state.accepted && !V.replayScene && !V.statFreeze && !V.frozenValues && V.avery_fate === 'ascended' && V.fake_artefact !== 'Avery';
  }

  public get canAudience(): boolean {
    return this.active && this.state.recognized && this.company.available && this.company.open && this.state.audience_day !== Math.floor(Time.days);
  }

  private get jordanAvailable(): boolean {
    return (
      this.active &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.daily?.jordanMissing &&
      V.combat !== 1 &&
      !V.possessed &&
      C.npc.Jordan?.state === 'active' &&
      V.spear_vessel !== 'held' &&
      !(V.temple_spear_mission == null && ['monk', 'priest'].includes(V.temple_rank) && V.grace >= 100)
    );
  }

  public get canTellJordan(): boolean {
    return !this.state.jordan_told && this.jordanAvailable;
  }

  public get canLeaveAccount(): boolean {
    return this.state.jordan_told && !this.state.jordan_account && ['monk', 'priest'].includes(V.temple_rank) && this.jordanAvailable;
  }

  public prepare(): boolean {
    if (!this.canPrepare) return false;
    this.state.prepared_day = Math.floor(Time.days);
    return true;
  }

  public propose(): boolean {
    if (!this.canPropose) return false;
    this.state.proposed = true;
    this.company.avery.state.decision = 'continue';
    return true;
  }

  public accept(): boolean {
    if (!this.negotiation || !this.backing || !this.steady) return false;
    this.state.accepted = true;
    if (this.informed) earn(this.company.finance.core, 'Deadwood Reblooms Follow the Money');
    return true;
  }

  public withdraw(): void {
    if (this.active || V.replayScene || V.statFreeze) return;
    this.state.proposed = false;
    this.state.accepted = false;
  }

  public audience(character: 'avery' | 'harper' | 'remy'): boolean {
    if (!this.canAudience || !['avery', 'harper', 'remy'].includes(character)) return false;
    const npc = C.npc[{ avery: 'Avery', harper: 'Harper', remy: 'Remy' }[character]];
    if (npc?.state !== 'active' || (character === 'avery' && (V.avery_injury || V.avery_mansion?.schedule === 'away'))) return false;
    this.state.audience_day = Math.floor(Time.days);
    this.state.audience = character;
    return true;
  }

  public tellJordan(): boolean {
    if (!this.canTellJordan) return false;
    this.state.jordan_told = true;
    return true;
  }
}
