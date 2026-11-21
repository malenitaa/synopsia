import { describe, expect, it } from 'vitest';
import type { GroupPick } from '#domain/group-watchlist.ts';
import { OPTIONS, topOptions } from '#ui/group-cards.ts';
import { en } from '#ui/i18n/en.ts';

const pick = (title: string, people: number): GroupPick => ({
  film: { title, year: 2000 },
  people,
});

describe('the group pick shown as options', () => {
  it('shows the first three films as options, and the rest as a list', () => {
    const picks = ['A', 'B', 'C', 'D', 'E'].map((t, i) => pick(t, 5 - i));
    const { options, rest } = topOptions(picks);
    expect(OPTIONS).toBe(3);
    expect(options.map((p) => p.film.title)).toEqual(['A', 'B', 'C']);
    expect(rest.map((p) => p.film.title)).toEqual(['D', 'E']);
    expect(topOptions(picks.slice(0, 2))).toEqual({ options: picks.slice(0, 2), rest: [] });
  });

  it('names each option by its number', () => {
    expect(en.group.option(1)).toBe('Option 1');
    expect(en.group.option(3)).toBe('Option 3');
  });
});
