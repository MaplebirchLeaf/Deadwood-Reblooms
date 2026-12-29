import source from '@/assets/Finance/property/residents.yaml';
import type { LocalizedText } from '../Catalog';

interface Activity {
  label: LocalizedText;
  usual: LocalizedText;
  fond: LocalizedText;
  flirt?: LocalizedText & { label: LocalizedText };
  guarded?: LocalizedText;
  tease?: LocalizedText;
  expose?: LocalizedText;
  moments?: LocalizedText[];
  affection?: { fond: number; close: number; flirt?: number };
}

export interface HouseholdProfile {
  id: string;
  homes?: string[];
  welcome: LocalizedText & { after?: Record<string, LocalizedText> };
  evening: LocalizedText;
  activity: Activity;
}

export interface NightDialogue {
  dream: LocalizedText;
  awake: LocalizedText;
}

export interface ResidentProfile extends HouseholdProfile {
  bath: { hour: number; minute: number; duration: number };
  night: NightDialogue & { uneasy?: NightDialogue };
}

export interface RuralResidentProfile extends HouseholdProfile {
  homes: [string];
  visit: {
    name: LocalizedText;
    rest?: LocalizedText;
    invite_passage: string;
    return_passage: string;
    offer: LocalizedText;
  };
}

export default class Profiles {
  public readonly town: Record<string, ResidentProfile> = {};
  public readonly rural: Record<string, RuralResidentProfile> = {};

  public constructor(core: typeof maplebirch) {
    const profiles = core.yaml.load(source) as Record<string, ResidentProfile | RuralResidentProfile>;
    for (const [id, profile] of Object.entries(profiles)) {
      if ('visit' in profile) this.rural[id] = { ...profile, id };
      else this.town[id] = { ...profile, id };
    }
  }
}
