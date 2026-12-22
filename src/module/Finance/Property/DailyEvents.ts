import source from '@/assets/Finance/property/daily-events.yaml';
import type { LocalizedText } from './Catalog';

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
    const data = core.yaml.load(source) as EventTable;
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
