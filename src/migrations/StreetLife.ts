type Due = { stage: string; fee: number } | null;
type OldStreet = {
  stories: Record<'landry' | 'wren' | 'mickey', { stage: number }>;
  jobs: { active: Due };
  smoke_bombs?: number;
  bounties: { active: Due; cooperating: boolean; completedTypes?: string[]; completed_types?: string[] };
  races: { played: Partial<Record<'novice' | 'open', number>>; watched: number };
  smuggler_pub: { cards: { mode: string | null; holdem: { joined: boolean; seats: { stack: number }[] } } };
  heist: {
    stage: string;
    settled: boolean;
    outcome: string;
    shares: { pc: number } | null;
    loot: number;
    campaign: { aftermath: { stage: number }; gold: { proceeds: number; trade: { stage: number } } } | null;
  };
};

// 需要早于原版 backComp。已有街头记录的档停用模块后也能交给原版审判。
export function preserveCrime(): void {
  if (V.StreetLife && V.objectVersion && V.crime?.events) V.objectVersion.crime ??= 1;
}

export default function convertStreetLife(): void {
  if (!V.StreetLife || !('stories' in V.StreetLife)) return;
  const { stories, jobs, bounties, heist, smuggler_pub, races, smoke_bombs } = V.StreetLife as unknown as OldStreet;

  // 只结清已交货的报酬、已定的个人分成和桌上未下注的筹码。
  if (jobs.active?.stage === 'settlement') V.money += jobs.active.fee;
  if (bounties.active?.stage === 'settlement') {
    const { fee } = bounties.active;
    const completed = bounties.completed_types ?? bounties.completedTypes;
    V.money += fee + (bounties.cooperating && completed?.length === 12 ? Math.floor((fee * 15) / 100) : 0);
  }
  if (heist.stage === 'settlement' && !heist.settled) {
    const { outcome, campaign, shares } = heist;
    if (outcome === 'reported' || outcome === 'sting') V.money += 250000;
    if (outcome === 'success' && shares && (!campaign || (campaign.aftermath.stage >= 6 && campaign.gold.trade.stage === 5)))
      V.money += Math.floor(((campaign?.gold.proceeds ?? heist.loot) * shares.pc) / 100);
  }
  const { mode, holdem } = smuggler_pub.cards;
  if (mode === 'holdem' && holdem.joined) V.money += holdem.seats[0].stack;

  for (const id of ['rookie', 'professional', 'veteran']) {
    const old = 'deadwood_street_heist_' + id;
    const npc = V.per_npc[old];
    if (!npc) continue;
    const key = 'deadwood-reblooms:street:' + id;
    Object.assign(npc, { per: key, name_known: 1, street_role: npc.heist.role });
    delete npc.heist;
    V.per_npc[key] = npc;
    delete V.per_npc[old];
  }
  if (bounties.cooperating) maplebirch.npc.memory('Grant').add('cooperating');

  // 旧银行案的 heist 即使闲置也是对象，不能当作进行中的码头窃案。
  const {
    ammo,
    reputation,
    races: { completed, wins, earned, fees }
  } = V.StreetLife;
  if (smoke_bombs !== undefined) ammo.smoke = smoke_bombs;
  const stage = stories.mickey.stage === 4 ? 'done' : stories.wren.stage === 4 ? 'mickey' : stories.landry.stage === 4 ? 'wren' : 'offer';
  const { played, watched } = races;
  const night = Math.max(played.novice ?? -1, played.open ?? -1, watched);
  const entries = (['novice', 'open', 'watch'] as const).filter(id => night >= 0 && (id === 'watch' ? watched : played[id]) === night);
  Object.assign(V, { StreetLife: { ammo, reputation, stage, races: { completed, wins, earned, fees, night, entries } } });
}
