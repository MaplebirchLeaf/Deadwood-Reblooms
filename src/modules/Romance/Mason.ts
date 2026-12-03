import Courtship from './Courtship';
import Gifts from './Gifts';

type Place = 'garden' | 'pool' | 'lake';
export type MasonTopic = 'teaching' | 'pond' | 'seasons' | 'trust';
export type MasonFoodPreference = 'favourite' | 'sweet' | 'spicy' | 'alcohol' | 'drink' | 'ordinary';

export default class Mason extends Courtship {
  public readonly gifts = new Gifts(this.core, this.name, () => this.ready);

  public constructor(core: typeof maplebirch) {
    super(core, 'Mason', [15, 25, 35]);
  }

  protected get here(): boolean {
    return V.location === 'lake' && !!V.mason_pond && !!V.daily.masonLake && Time.dayState === 'dusk';
  }

  public get canFollow(): boolean {
    return this.ready && V.passage === 'Mason Walk' && V.NPCList[0]?.fullDescription === 'Mason' && this.state?.story === 'open' && !this.state.followup;
  }

  public get canTalk(): boolean {
    return this.ready && !V.worn.face.type.includes('gag') && !V.DeadwoodReblooms.daily.mason.talk;
  }

  public preference(type: string): MasonFoodPreference {
    if (type === 'prawn_bisque') return 'favourite';
    if (type === 'chelsea_bun' || setup.foodstuff[type]?.food?.tags?.includes('sweet')) return 'sweet';
    if (setup.foodstuff[type]?.food?.tags?.includes('alcohol')) return 'alcohol';
    if (setup.foodstuff[type]?.food?.tags?.includes('spicy')) return 'spicy';
    return setup.foodstuff[type]?.food?.tags?.includes('drink') ? 'drink' : 'ordinary';
  }

  public hasTalked(topic: MasonTopic): boolean {
    return !!this.state?.talk_topics?.includes(topic);
  }

  public talk(topic: MasonTopic): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Mason Talk' || !this.canTalk) return false;
    V.DeadwoodReblooms.daily.mason.talk = true;
    if (this.state) {
      const topics = (this.state.talk_topics ??= []);
      if (!topics.includes(topic)) topics.push(topic);
    }
    return true;
  }

  public available(place: Place): boolean {
    const state = this.state;
    if (!this.ready || !state?.together || state[`${place}_day`] === Time.days || V.exposed > 0) return false;
    switch (place) {
      case 'garden':
        return V.location === 'home' && V.mason_pond === 5 && Time.dayState === 'dusk';
      case 'pool':
        return V.location === 'pool' && Time.schoolDay && ((Time.hour === 14 && Time.minute >= 45) || (Time.hour === 15 && Time.minute <= 15));
      case 'lake':
        return V.location === 'lake' && !Weather.isFrozen('lake') && Time.dayState === 'dusk' && !V.daily.masonLake;
    }
  }

  public visit(place: Place): boolean {
    const state = this.state;
    if (!state || !this.available(place)) return false;
    state[`${place}_day`] = Time.days;
    return true;
  }
}
