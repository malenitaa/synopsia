// How many pages one caller may read from Letterboxd through us in a window, so the endpoint
// cannot be used to read Letterboxd at scale. It lives in the memory of one server instance,
// so it slows a scraper down rather than stopping one; a limit at the edge of the host is the
// one that holds across instances.

/**
 * Who is counted for an address. One IPv6 subscriber usually holds a whole /64, so the first
 * four groups count as one caller; an IPv4 address, plain or mapped into IPv6, is itself.
 */
export function callerOf(address: string): string {
  if (!address.includes(':') || /^::ffff:\d+\.\d+\.\d+\.\d+$/i.test(address)) return address;
  const [head = '', tail = ''] = address.toLowerCase().split('::');
  const left = head === '' ? [] : head.split(':');
  const right = tail === '' ? [] : tail.split(':');
  const groups = address.includes('::')
    ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
    : left;
  return `${groups
    .slice(0, 4)
    .map((g) => g.replace(/^0+(?=.)/, ''))
    .join(':')}::/64`;
}

/**
 * A function that says, for a caller, whether they may read one more page now. A caller is
 * forgotten when their window is over, whether or not anyone asks again.
 */
export function rateLimit(max: number, windowMs: number, now: () => number = Date.now) {
  const seen = new Map<string, { count: number; until: number }>();
  return (caller: string): boolean => {
    const t = now();
    const entry = seen.get(caller);
    if (!entry || entry.until <= t) {
      const fresh = { count: 1, until: t + windowMs };
      seen.set(caller, fresh);
      // A timer does not keep the server running.
      setTimeout(() => {
        if (seen.get(caller) === fresh) seen.delete(caller);
      }, windowMs).unref();
      return true;
    }
    entry.count += 1;
    return entry.count <= max;
  };
}

/**
 * The limit on Letterboxd pages: one for each caller and one for everyone together, which a
 * scraper that changes address cannot get around. A caller past their own limit uses up nothing
 * of the one for everyone.
 */
export function pageLimit(
  { perCaller, inAll, windowMs }: { perCaller: number; inAll: number; windowMs: number },
  now: () => number = Date.now,
) {
  const takeOwn = rateLimit(perCaller, windowMs, now);
  const takeShared = rateLimit(inAll, windowMs, now);
  return (caller: string): boolean => takeOwn(caller) && takeShared('everyone');
}
