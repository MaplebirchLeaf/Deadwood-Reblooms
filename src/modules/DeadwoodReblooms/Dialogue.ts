export type LocalizedText = { EN: string; CN: string };

export function localized(value: LocalizedText | undefined): value is LocalizedText {
  return typeof value?.EN === 'string' && value.EN.length > 0 && typeof value.CN === 'string' && value.CN.length > 0;
}
