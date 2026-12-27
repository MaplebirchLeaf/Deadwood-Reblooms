import type Orchard from '../Orchard';
import type { OrchardSite } from '../Orchard';
import { species, harvest_tiers, soil_multipliers, off_season_yield_multiplier, orchard_sites, fruiting_days, harvest_batches, moisture_days, type OrchardTree } from './Species';

const sites = Object.keys(orchard_sites) as OrchardSite[];

export default class Growth {
  public constructor(private readonly orchard: Orchard) {}

  public expand(): void {
    const { state } = this.orchard;
    // 扩地时只补新树位，旧树、土壤和开垦进度保留。
    for (const site of sites) {
      const layout = orchard_sites[site];
      for (let index = state[site].length; index < layout.plots; index++) {
        state[site].push(null);
        if (!state.unlocked[site]) continue;
        const quality = this.orchard.core.get('DeadwoodReblooms')!.random.int(1, 3);
        state.soil[site].push({ base_quality: quality, quality });
        state.clearing[site].push(index < layout.initial_plots ? 0 : layout.clearing_minutes);
      }
    }
  }

  private get shrine(): boolean {
    return !!this.orchard.core.get('MoreTransformations') && C.npc.Tsukihan?.init === 1 && C.npc.Tsukihan.state === 'active';
  }

  public water(rain = Weather.precipitation === 'rain'): void {
    const { state, core } = this.orchard;
    const staff = core.get('Finance')?.realEstate.staff;
    for (const site of sites) {
      if (!state.unlocked[site]) continue;
      if (!rain && !(site === 'farm' && this.orchard.irrigated) && !(site === 'shrine' && this.shrine && Time.hour >= 17) && !(orchard_sites[site].home_passage && staff?.canTend(site, Time.date)))
        continue;
      if (site === 'farm') for (const vine of Object.values(state.vines)) vine.moisture = moisture_days;
      for (const tree of state[site]) if (tree) tree.moisture = moisture_days;
    }
  }

  public overnight(): void {
    const { state, core, countryside } = this.orchard;
    const estate = core.get('Finance')?.realEstate;
    const midnight = new window.DateTime((state.day + 1) * 86400);
    const growingDay = new window.DateTime(midnight).addHours(-12);
    const season = Time.getSeason(growingDay);
    const bloodMoon = Weather.getBloodMoon(midnight);
    for (const site of sites) {
      if (!state.unlocked[site]) continue;
      const apiary = site === 'farm' ? countryside.apiary : (site === 'sluice' || site === 'lakeside') && estate?.canVisit(site) ? countryside.homeApiaries[site] : undefined;
      const pollinators = apiary?.pollinators(growingDay) ?? 0;
      const watered =
        (site === 'farm' && this.orchard.irrigated && state.irrigation_since < midnight.timeStamp) ||
        (site === 'shrine' && this.shrine) ||
        (orchard_sites[site].home_passage && estate?.staff.canTend(site, growingDay));
      if (site === 'farm') this.orchard.trellis.overnight(season, !!watered);
      for (const [index, tree] of state[site].entries()) {
        if (!tree) continue;
        const soil = state.soil[site][index];
        const data = species[tree.species];
        if (watered) tree.moisture = moisture_days;
        const wasMature = tree.growth >= data.mature_days;
        if (!wasMature && tree.moisture > 0) tree.growth = Math.min(data.mature_days, tree.growth + (tree.fertiliser > 0 ? 2 : 1));
        tree.fruiting ??= 0;
        if (wasMature && tree.moisture > 0 && tree.fruit.length < harvest_batches) tree.fruiting++;
        if (tree.fruiting >= fruiting_days && tree.fruit.length < harvest_batches) {
          const type = bloodMoon && data.blood_moon_fruit ? data.blood_moon_fruit : tree.species;
          if (setup.foodstuff[type]) {
            const amount = this.yield(tree, soil.quality, season);
            const extra = Math.ceil((amount * pollinators) / 10);
            tree.fruit.push({ type, amount: amount + extra });
            tree.fruiting = 0;
          }
        }
        tree.moisture = Math.max(0, tree.moisture - 1);
        if (tree.fertiliser > 0 && --tree.fertiliser === 0 && !V.backgroundTraits.includes('greenthumb')) soil.quality = soil.base_quality;
      }
    }
  }

  /** 果园与原版种植共用收成倍率设置。 */
  private yield(tree: OrchardTree, quality: number, season: string): number {
    const tier = harvest_tiers.filter(tier => tree.harvests >= tier.harvests).at(-1)!;
    const upper = Math.floor(window.currentSkillValue('tending') / tier.skill_divisor + tier.upper_base);
    const amount = this.orchard.core.get('DeadwoodReblooms')!.random.int(10, Math.max(10, upper));
    const data = species[tree.species];
    const multiplier = data.yield_multiplier * soil_multipliers[Math.clamp(quality - 1, 0, 3)] * (data.fruit_seasons.includes(season) ? 1 : off_season_yield_multiplier);
    return this.orchard.countryside.yield(amount * multiplier);
  }
}
