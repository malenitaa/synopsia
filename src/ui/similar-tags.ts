// What two films share, as the short tags under a poster of Similar films.
import type { NamedShared } from '#adapters/similar-api/protocol.ts';
import type { Messages } from './i18n/en.ts';

/** At most this many tags fit on one line under a poster. */
const TAGS = 3;

export type SimilarTag = { text: string; sentence: string };

/**
 * The first tags of what two films share, only of what has a name. Someone who directs and acts
 * in both films is one tag, under the first reason.
 */
export function similarTags(shared: readonly NamedShared[], t: Messages['similar']): SimilarTag[] {
  const tags = new Map<string, SimilarTag>();
  for (const { kind, label } of shared) {
    if (label === null) continue;
    const text = t.tag(kind, label);
    if (!tags.has(text)) tags.set(text, { text, sentence: t.shared(kind, label) });
  }
  return [...tags.values()].slice(0, TAGS);
}
