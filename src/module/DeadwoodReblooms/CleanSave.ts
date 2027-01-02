import Base, { stateModules } from '@/compat/Base';
import { beforeFill as migrateHawks } from '@/migrations/BirdTower';
import { contents, loan } from '../Equipment/Carry';

declare const __DEADWOOD_ITEMS__: { clothes: string[]; food: string[] };

const clothes = new Set(__DEADWOOD_ITEMS__.clothes);
const food = new Set(__DEADWOOD_ITEMS__.food);
const residents = ['Adrian', 'Grant', 'Marlow', 'Tsukihan'];
const transformations = ['horse', 'whale', 'raven', 'undead', 'vampire'];
const relics = ['antiquegoldpriestess', 'antiquecursedcoin', 'antiquebrasscrewtag'];
const owned = /^(?:deadwood_reblooms(?:_|$)|deadwood-reblooms[:-]|Deadwood Reblooms )/;

function removeFields(data: object | undefined, keys?: Iterable<string>): void {
  if (!data) return;
  for (const key of keys ?? Object.keys(data).filter(name => owned.test(name))) delete (data as Record<string, unknown>)[key];
}

type Item = {
  name: string;
  slot: string;
  index: number;
  lastTaken?: string;
  shop?: string[];
  holdPosition?: string;
  temp?: number;
  [loan]?: string;
  [contents]?: (Item | null)[];
};

function cleanWardrobe(vars: typeof V): void {
  const home = vars.wardrobe;
  const returned = new Set<Item>();
  const keep = (item: Item) => {
    for (const piece of item[contents] ?? []) if (piece) restore(piece);
    if (clothes.has(item.name) || item[loan]) return false;
    removeFields(item);
    if (Array.isArray(item.shop)) item.shop = item.shop.filter(shop => !owned.test(shop));
    if (item.lastTaken && owned.test(item.lastTaken)) item.lastTaken = 'wardrobe';
    return true;
  };
  const restore = (item: Item) => {
    if (!item.index || returned.has(item)) return;
    if (!keep(item) || item.temp) return;
    returned.add(item);
    if (item.slot === 'handheld_left') item.slot = 'handheld';
    if (item.slot === 'handheld') item.holdPosition = setup.clothes.handheld[item.index]?.holdPosition;
    item.lastTaken = 'wardrobe';
  };
  for (const item of vars.Equipment?.pockets ?? []) if (item) restore(item);
  for (const slots of [vars.worn, vars.carried]) {
    if (slots.handheld_left) restore(slots.handheld_left);
    delete slots.handheld_left;
    for (const [slot, item] of Object.entries(slots)) {
      if (item && !keep(item as Item)) slots[slot] = clone(setup.clothes[slot][0]);
    }
  }
  const stores: Record<string, Record<string, Item[]> | string> = { ...vars.wardrobes, wardrobe: home, store: vars.store };
  for (const [id, slots] of Object.entries(stores)) {
    if (!slots || typeof slots !== 'object') continue;
    const retired = owned.test(id);
    for (const [slot, items] of Object.entries(slots)) {
      if (!Array.isArray(items) || (slot !== 'handheld_left' && !setup.clothes[slot])) continue;
      if (retired || slot === 'handheld_left') {
        for (const item of items) restore(item);
        delete slots[slot];
      } else slots[slot] = items.filter(keep);
    }
    if (retired) delete vars.wardrobes[id];
  }
  for (const item of returned) home[item.slot].push(item);
  if (owned.test(vars.wardrobe_location)) vars.wardrobe_location = 'wardrobe';
  if (owned.test(vars.wardrobes.shopReturn)) vars.wardrobes.shopReturn = 'wardrobe';
  for (const slots of [vars.tryOn?.tryingOn, vars.tryOn?.ownedStored]) delete slots?.handheld_left;
  for (const outfit of vars.outfit ?? []) {
    for (const [slot, name] of Object.entries(outfit)) {
      if (slot === 'handheld_left') delete outfit[slot];
      else if (typeof name === 'string' && setup.clothes[slot] && clothes.has(name)) outfit[slot] = 'naked';
      else continue;
      removeFields(outfit.colors, [slot, slot + 'custom']);
      delete outfit.positions?.[slot];
    }
  }
  vars.specialClothes = vars.specialClothes.filter(({ name }: Item) => !clothes.has(name) && name !== 'ivory necklace');
}

function cleanNPCs(vars: typeof V): void {
  vars.NPCName = vars.NPCName.filter(npc => !residents.includes(npc.nam));
  vars.NPCNameList = vars.NPCName.map(npc => npc.nam);
  for (const npc of vars.NPCName) removeFields(npc, ['conviction', 'doubt', 'suspicion', 'rapport']);
  removeFields(vars.npcMemories, residents);
  removeFields(vars.per_npc);
  const records: Record<string, { memories?: object; transformation?: Record<string, unknown> }> = vars.maplebirch?.npc ?? {};
  removeFields(
    records,
    residents.map(name => name.toLowerCase())
  );
  for (const [name, record] of Object.entries(records)) {
    removeFields(record.memories);
    if (['robin', 'sydney', 'kylar'].includes(name)) delete record.transformation?.vampire;
    if (name === 'sydney') removeFields(record.transformation, ['angel', 'fallen', 'demon']);
  }
  const love = vars.loveInterest;
  const partners = [love.primary, love.secondary, love.tertiary, ...(vars.MoreLoveInterestsAndNPCAvatars?.extra ?? [])];
  const extra = [...residents, 'Charlie', 'Mason', 'Remy', 'Wren'];
  [love.primary = 'None', love.secondary = 'None', love.tertiary = 'None'] = partners.filter(name => name && name !== 'None' && !extra.includes(name));
  if (vars.temple_rank === 'priest') vars.temple_rank = 'monk';
  if (vars.sydney?.rank === 'priest') vars.sydney.rank = 'monk';
  removeFields(vars.daily?.school, ['deadwood_reblooms', 'campus_encounters']);
  removeFields(vars.daily?.kylar);
  removeFields(vars.daily?.whitney);
  migrateHawks(vars);
  for (const child of vars.childRecords ?? []) {
    if (child.species !== 'hawk') continue;
    removeFields(child, ['hawk_growth']);
    const dev = child.development;
    if (!dev) continue;
    if (dev.location === 'otherNest') dev.location = 'tower';
    if (typeof dev.activity === 'string' && /^(?:Fledgling_|Subadult_|hunting$|rest$|explore$|beg$|GreatHawk$)/.test(dev.activity)) {
      dev.activity = 'noEvent';
      dev.event = false;
    }
  }
  delete vars.bird?.upgrades?.otherNest;
}

export default function cleanSave(vars: typeof V): void {
  Base.restoreSizeLimits(vars);
  cleanWardrobe(vars);
  cleanNPCs(vars);
  removeFields(vars.maplebirch?.transformation, transformations);
  removeFields(vars.transformationParts, transformations);
  removeFields(vars.transformationParts?.traits, ['hooves', 'sweatblood', 'deep_diver', 'finned_limbs', 'ravenFeathers']);
  removeFields(vars.chimera, ['demonhorse', 'angelraven', 'demonraven', 'fallenraven', 'angelvampire', 'demonvampire', 'fallenvampire']);
  removeFields(vars.options?.maplebirch, ['modhint', 'mobile_status_bars', 'mobile_history', 'hideEarSlimeParasites', 'CelestialAnomalies', 'LifeSimulation', 'LongerCombat', 'DynamicMusic']);
  removeFields(vars.crime?.events);
  removeFields(vars.feats?.currentSave);
  removeFields(vars.feats?.allSaves);
  const boosts = vars.featsBoosts;
  if (boosts) {
    for (const key of Object.keys(boosts.upgrades)) {
      if (owned.test(key)) boosts.pointsUsed = Math.max(0, boosts.pointsUsed - boosts.upgrades[key]);
    }
    for (const field of ['upgrades', 'upgradeDetails', 'purchased', 'missing', 'name', 'hidden']) removeFields(boosts[field]);
  }
  for (const stock of [vars.foodstuff, vars.stall_stats, vars.fishing?.record]) removeFields(stock, food);
  vars.plants_known = vars.plants_known.filter((key: string) => !food.has(key));
  for (const plots of Object.values(vars.plots) as { plant: string }[][]) {
    for (const plot of plots) if (food.has(plot.plant)) Object.assign(plot, setup.tending.plot_base);
  }
  const museum = vars.museumAntiques;
  if (museum) {
    for (const key of relics) {
      const status = museum.antiques[key];
      if (['museum', 'stolen', 'recovered'].includes(status)) museum.museumCount = Math.max(0, museum.museumCount - 1);
      if (status === 'stolen' || status === 'recovered') museum.stolenCount = Math.max(0, museum.stolenCount - 1);
      if (status === 'recovered') museum.recoveredCount = Math.max(0, museum.recoveredCount - 1);
      delete museum.antiques[key];
    }
    museum.maxCount = Object.keys(museum.antiques).length;
  }
  vars.museumAntiqueJournalHints = vars.museumAntiqueJournalHints.filter((key: string) => !relics.includes(key));
  if (relics.includes(vars.museum?.antiqueHint)) delete vars.museum.antiqueHint;
  if (relics.includes(vars.winterHint)) vars.winterHint = 'notGiven';
  removeFields(vars, stateModules);
}
