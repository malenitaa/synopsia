// What is reported when something unexpected fails on the server. The text of an error can
// quote what it was working on, such as a film title or a line of a file, so it is never
// reported: only the kind of error and where in the code it was thrown.

export interface ErrorEvent {
  /** The class of the error, such as "TypeError". */
  name: string;
  /** The route pattern, such as "/api/films/[id]/similar": never the address asked for. */
  route: string | null;
  status: number;
  /** Where it was thrown: function, file name and line. No folders and no error text. */
  frames: string[];
}

const MAX_FRAMES = 10;
// A stack line: "at fn (path:line:col)" or "at path:line:col".
const FRAME = /^\s*at (?:([\w.$<>]+) \()?(?:[^()\s]*[/\\])?([\w.$-]+:\d+:\d+)\)?$/;

export function errorEvent(
  error: unknown,
  where: { route: string | null; status: number },
): ErrorEvent {
  const isError = error instanceof Error;
  const name = isError && /^[A-Za-z]+$/.test(error.name) ? error.name : 'unknown';
  const frames: string[] = [];
  for (const line of (isError ? (error.stack ?? '') : '').split('\n')) {
    const match = FRAME.exec(line);
    if (match?.[2]) frames.push(match[1] ? `${match[1]} ${match[2]}` : match[2]);
    if (frames.length === MAX_FRAMES) break;
  }
  return { name, route: where.route, status: where.status, frames };
}

/** One line per error, in the log of the host. It is the only log line synopsia writes. */
export function reportError(
  event: ErrorEvent,
  write: (line: string) => void = (line) => console.error(line),
): void {
  write(JSON.stringify(event));
}
