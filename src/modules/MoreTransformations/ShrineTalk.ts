import source from '@/assets/temple/shrine-talk.yaml';
import { localized, type LocalizedText } from '../DeadwoodReblooms/Dialogue';

interface Reply {
  label: LocalizedText;
  text: LocalizedText;
}

type Topic = Record<'ask' | 'tell' | 'listen', Reply> & { intro: LocalizedText };

export default function loadShrineTalk(core: typeof maplebirch): Record<string, Topic> {
  const topics = core.yaml.load(source) as Record<string, Topic> | null;
  if (!topics || typeof topics !== 'object' || Array.isArray(topics)) throw new Error('Invalid shrine-talk.yaml.');
  for (const name of ['shrine', 'birds', 'town', 'personal', 'seasons', 'folklore', 'feathers', 'together']) {
    const topic = topics[name];
    if (!localized(topic?.intro)) throw new Error(`Invalid shrine-talk.yaml ${name}.intro.`);
    for (const step of ['ask', 'tell', 'listen'] as const) {
      if (!localized(topic[step]?.label) || !localized(topic[step]?.text)) throw new Error(`Invalid shrine-talk.yaml ${name}.${step}.`);
    }
  }
  return topics;
}
