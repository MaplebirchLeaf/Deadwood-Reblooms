import type StreetLife from '../StreetLife';
import SmugglerCards, { pubCardPassages } from './SmugglerCards';

interface PubState {
  listen_day: number;
  rest_at: number;
  tea_day: number;
  tea_count: number;
  shift_day?: number;
  flirt_day?: number;
  wren_day?: number;
  last: {
    action: 'tea' | 'rest' | 'listen' | 'shift' | 'flirt' | 'wren';
    at: number;
    outcome: 'done' | 'interrupted';
    pay?: number;
    tip?: number;
    skill?: 'hands' | 'voice' | 'words';
    close?: boolean;
  } | null;
  cards: typeof SmugglerCards.defaults;
}

/** 酒馆小事只在点击时推进，日限额随存档保存，正文和侧栏读取不结算。 */
export default class SmugglerPub {
  public static readonly defaults: PubState = { listen_day: -1, rest_at: -3600, tea_day: -1, tea_count: 0, last: null, cards: SmugglerCards.defaults };
  public readonly cards: SmugglerCards;

  public constructor(private readonly street: StreetLife) {
    this.cards = new SmugglerCards(this);
  }

  public get core(): typeof maplebirch {
    return this.street.core;
  }

  public get state(): PubState {
    return V.StreetLife.smuggler_pub;
  }

  public get picture(): boolean {
    const passage = this.street.core.passage.title;
    return (
      /^Smuggler Pub(?: |$)/.test(passage) ||
      /^Deadwood Reblooms Smuggler Pub(?: |$)/.test(passage) ||
      [
        ...Object.values(pubCardPassages),
        'Deadwood Reblooms Street Weapon Shop',
        'Deadwood Reblooms Street Work',
        'Deadwood Reblooms Street Crew',
        'Deadwood Reblooms Street Heist Plan',
        'Deadwood Reblooms Street Heist Preparation',
        'Deadwood Reblooms Street Heist Candidate',
        'Deadwood Reblooms Street Heist Debrief',
        'Deadwood Reblooms Street Heist Contacts',
        'Deadwood Reblooms Street Mickey'
      ].includes(passage) ||
      /^Deadwood Reblooms Street (?:Landry|Wren|Mickey) (?:Offer|Debrief)$/.test(passage) ||
      (passage === 'Deadwood Reblooms Street Cargo' && V.StreetLife.jobs.site === 'smuggler')
    );
  }

  public get available(): boolean {
    return this.present && ['Smuggler Pub', 'Deadwood Reblooms Smuggler Pub'].includes(this.street.core.passage.title);
  }

  public get gamblingAvailable(): boolean {
    return this.present && ['Deadwood Reblooms Smuggler Pub', ...Object.values(pubCardPassages)].includes(this.core.passage.title) && V.stress < V.stressmax && !window.pcAreArmsBound('any');
  }

  public get present(): boolean {
    return (
      V.location === 'underground' &&
      V.smuggler_pub_known === 1 &&
      this.street.available &&
      !this.street.heist.busy &&
      !this.street.bounties.busy &&
      !(V.temple_spear_mission >= 1 && !V.smuggler_pub_zephyr) &&
      !(C.npc.Wren.love >= 40 && !V.smuggler_pub_wren)
    );
  }
}
