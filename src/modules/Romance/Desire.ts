const affectionMax = {
  Robin: 100,
  Whitney: 30,
  Eden: 200,
  Kylar: 100,
  Avery: 100,
  Alex: 100,
  Sydney: 150,
  get Gwylan(): number {
    return window.getSpecialSets(set => set.shop.includes('forest')).length * 2;
  },
  Mason: 50,
  Wren: 50,
  Remy: 100,
  Tsukihan: 100
};

const passiveLimit = 40;

export default class Desire {
  public daily(): void {
    for (const name of Object.keys(affectionMax) as (keyof typeof affectionMax)[]) {
      if (!window.isLoveInterest(name)) continue;
      const npc = C.npc[name];
      if (npc?.init !== 1 || (npc.state !== 'active' && npc.state !== 'rescued')) continue;
      if (!window.isPossibleLoveInterest(name) || !Number.isFinite(npc.lust) || npc.lust >= passiveLimit) continue;

      const max = affectionMax[name];
      if (max <= 0 || !Number.isFinite(npc.love)) continue;
      const affection = npc.love / max;
      if (affection >= 0.5) npc.lust = Math.min(passiveLimit, npc.lust + (affection >= 0.8 ? 2 : 1));
    }
  }
}
