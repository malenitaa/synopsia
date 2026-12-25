import { afterEach, describe, expect, it, vi } from 'vitest';
import { callerOf, rateLimit } from '#adapters/letterboxd-public/rate-limit.ts';

describe('who the Letterboxd page limit counts', () => {
  it('given two IPv6 addresses of the same /64, when they read pages, then they share one quota', () => {
    const take = rateLimit(2, 1000, () => 0);
    const one = callerOf('2001:db8:1:2:aaaa::1');
    const other = callerOf('2001:0db8:0001:0002:ffff:ffff:ffff:ffff');
    expect(one).toBe(other);
    expect([take(one), take(other), take(one)]).toEqual([true, true, false]);
  });

  it('given addresses in different /64s, when they are counted, then each is its own caller', () => {
    expect(callerOf('2001:db8:1:2::1')).not.toBe(callerOf('2001:db8:1:3::1'));
    expect(callerOf('::1')).toBe('0:0:0:0::/64');
  });

  it('given IPv4, plain or mapped into IPv6, when it is counted, then the address itself is the caller', () => {
    expect(callerOf('203.0.113.7')).toBe('203.0.113.7');
    expect(callerOf('::ffff:203.0.113.7')).toBe('::ffff:203.0.113.7');
  });
});

describe('how long the Letterboxd page limit remembers a caller', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('given a caller, when their window is over, then the server no longer holds their address, though nobody else asks', () => {
    vi.useFakeTimers();
    const set = vi.spyOn(Map.prototype, 'set');
    const take = rateLimit(1, 1000);
    take('203.0.113.7');
    const maps = set.mock.contexts as Map<unknown, unknown>[];
    const seen = maps.find((map) => map.has('203.0.113.7'));
    vi.advanceTimersByTime(999);
    expect(seen?.has('203.0.113.7')).toBe(true);
    expect(take('203.0.113.7')).toBe(false);
    vi.advanceTimersByTime(1);
    expect(seen?.has('203.0.113.7')).toBe(false);
    expect(take('203.0.113.7')).toBe(true);
  });
});
