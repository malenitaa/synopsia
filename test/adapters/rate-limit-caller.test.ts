import { describe, expect, it } from 'vitest';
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
