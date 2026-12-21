export default class Exhibitionism {
  public get comfortable(): boolean {
    if (!V.Breakthroughs || !V.Breakthroughs.traits.exhibitionism || V.exposedRaw < 1) return false;
    return V.exposedRaw >= 2 ? V.uncomfortable.nude === false : V.uncomfortable.underwear === false;
  }
}
