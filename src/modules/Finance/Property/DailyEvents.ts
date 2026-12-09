import source from '@/assets/finance/property/daily-events.yaml';
import { localized, type LocalizedText } from '../../DeadwoodReblooms/Dialogue';

interface Chore {
  icon: string;
  entry: LocalizedText;
  label: LocalizedText;
  prompt: LocalizedText;
  finish: LocalizedText;
  stress?: number;
}

interface Invitation {
  prompt: LocalizedText;
  join: LocalizedText;
  decline: LocalizedText;
  label?: LocalizedText;
}

interface EventTable {
  resident_variants: number;
  house: Chore[];
  residents: Record<string, Invitation> & { default: Invitation & { label: LocalizedText } };
}

export default class DailyEvents {
  public readonly house: Chore[];
  public readonly residents: EventTable['residents'];
  public readonly variants: number;

  public constructor(core: typeof maplebirch) {
    const data = core.yaml.load(source) as EventTable | null;
    if (!data || !Number.isSafeInteger(data.resident_variants) || data.resident_variants < 1 || !Array.isArray(data.house) || data.house.length < 5 || !localized(data.residents?.default?.label)) {
      throw new Error('Invalid daily-events.yaml.');
    }
    for (const [index, event] of data.house.entries()) {
      if (
        !event?.icon ||
        !localized(event.entry) ||
        !localized(event.label) ||
        !localized(event.prompt) ||
        !localized(event.finish) ||
        (event.stress !== undefined && (!Number.isFinite(event.stress) || event.stress >= 0))
      ) {
        throw new Error(`Invalid daily-events.yaml house[${index}].`);
      }
    }
    for (const [name, event] of Object.entries(data.residents)) {
      if (!localized(event?.prompt) || !localized(event.join) || !localized(event.decline) || (event.label !== undefined && !localized(event.label))) {
        throw new Error(`Invalid daily-events.yaml residents.${name}.`);
      }
    }
    this.house = data.house;
    this.residents = data.residents;
    this.variants = data.resident_variants;
  }

  public chore(index: number): Chore {
    return this.house[index] ?? this.house[4];
  }

  public resident(name: string | null): Invitation {
    return this.residents[name ?? 'default'] ?? this.residents.default;
  }
}
