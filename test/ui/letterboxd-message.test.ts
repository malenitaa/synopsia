import { describe, expect, it } from 'vitest';
import type { LetterboxdError } from '#adapters/letterboxd-public/read-profile.ts';
import { en } from '#ui/i18n/en.ts';
import { letterboxdErrorMessage } from '#ui/messages.ts';

describe('the message for a Letterboxd profile read error', () => {
  it('gives each kind its own sentence, none empty', () => {
    const kinds: LetterboxdError['kind'][] = [
      'invalid-username',
      'no-such-profile',
      'profile-unreadable',
      'no-films',
    ];
    const seen = new Set<string>();
    for (const kind of kinds) {
      const text = letterboxdErrorMessage(en, { kind });
      expect(text.trim(), kind).not.toBe('');
      seen.add(text);
    }
    expect(seen.size).toBe(kinds.length);
    expect(letterboxdErrorMessage(en, { kind: 'no-such-profile' })).toContain(
      'no Letterboxd profile',
    );
  });
});
