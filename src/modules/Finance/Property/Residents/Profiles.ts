import source from '@/assets/finance/property/residents.yaml';
import type { LocalizedText, Property } from '../Catalog';

interface Activity {
  label: LocalizedText;
  usual: LocalizedText;
  fond: LocalizedText;
  flirt?: LocalizedText & { label: LocalizedText };
  guarded?: LocalizedText;
  moments?: LocalizedText[];
  affection?: { fond: number; close: number; flirt?: number };
}

export interface HouseholdProfile {
  id: string;
  homes?: string[];
  welcome: LocalizedText;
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

  public constructor(core: typeof maplebirch, properties: readonly Property[]) {
    const data = core.yaml.load(source);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Property residents must be keyed by NPC name.');
    const homes = new Set(properties.map(property => property.id));
    const localized = (value: LocalizedText | undefined): boolean => typeof value?.EN === 'string' && value.EN.length > 0 && typeof value.CN === 'string' && value.CN.length > 0;
    for (const [id, entry] of Object.entries(data)) {
      const profile = entry as (Partial<ResidentProfile> & { visit?: RuralResidentProfile['visit'] }) | null;
      const activity = profile?.activity;
      if (!profile || !id || !localized(profile.welcome) || !localized(profile.evening) || !activity || ![activity.label, activity.usual, activity.fond].every(localized)) {
        throw new Error(`Property resident ${id} has incomplete dialogue.`);
      }
      if (
        (activity.flirt && !localized(activity.flirt.label)) ||
        [activity.flirt, activity.guarded].some(line => line !== undefined && !localized(line)) ||
        (activity.moments && (!Array.isArray(activity.moments) || !activity.moments.length || !activity.moments.every(localized)))
      ) {
        throw new Error(`Property resident ${id} has an incomplete dialogue variant.`);
      }
      if (profile.homes !== undefined && (!Array.isArray(profile.homes) || profile.homes.length === 0 || profile.homes.some(home => !homes.has(home)))) {
        throw new Error(`Property resident ${id} has an invalid list of homes.`);
      }
      if (profile.visit !== undefined) {
        const visit = profile.visit;
        if (
          profile.homes?.length !== 1 ||
          !visit ||
          !visit.invite_passage ||
          !visit.return_passage ||
          !localized(visit.name) ||
          !localized(visit.offer) ||
          (visit.rest !== undefined && !localized(visit.rest))
        )
          throw new Error(`Property resident ${id} has an invalid rural arrangement.`);
        this.rural[id] = { ...profile, id } as RuralResidentProfile;
      } else {
        const night = profile.night;
        if (!night || !localized(night.dream) || !localized(night.awake) || (night.uneasy && (!localized(night.uneasy.dream) || !localized(night.uneasy.awake)))) {
          throw new Error(`Property resident ${id} has incomplete night dialogue.`);
        }
        const bath = profile.bath;
        if (
          !bath ||
          !Number.isInteger(bath.hour) ||
          bath.hour < 0 ||
          bath.hour > 23 ||
          !Number.isInteger(bath.minute) ||
          bath.minute < 0 ||
          bath.minute > 59 ||
          !Number.isInteger(bath.duration) ||
          bath.duration <= 0 ||
          bath.hour * 60 + bath.minute + bath.duration > 1440
        )
          throw new Error(`Property resident ${id} has an invalid bath schedule.`);
        this.town[id] = { ...profile, id } as ResidentProfile;
      }
    }
  }
}
