import { execFile } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';

// The check that a scheduled workflow runs against the site, run here against a server of
// our own that answers what each case needs.
type Answer = { status: number; body: string };

let server: Server | undefined;

function serve(pages: Record<string, Answer>): Promise<string> {
  return new Promise((resolve) => {
    const started = createServer((request, response) => {
      const answer = pages[request.url ?? ''] ?? { status: 404, body: 'Not found' };
      response.writeHead(answer.status, { 'content-type': 'text/plain' });
      response.end(answer.body);
    });
    server = started;
    started.listen(0, '127.0.0.1', () => {
      resolve(`http://127.0.0.1:${(started.address() as AddressInfo).port}`);
    });
  });
}

function check(address: string): Promise<{ code: number; output: string }> {
  return new Promise((resolve) => {
    execFile('bash', ['scripts/uptime.sh', address], (error, stdout, stderr) => {
      resolve({ code: error ? Number(error.code) : 0, output: stdout + stderr });
    });
  });
}

const UP = {
  '/health': { status: 200, body: 'ok' },
  '/': { status: 200, body: '<title>synopsia · Film taste tools</title>' },
};

afterEach(() => {
  server?.close();
  server = undefined;
});

describe('the uptime check', () => {
  it('given the site answers, when the check runs, then it passes', async () => {
    const { code } = await check(await serve(UP));
    expect(code).toBe(0);
  });

  it('given nothing answers at the address, when the check runs, then it fails and says which path', async () => {
    const address = await serve(UP);
    server?.close();
    const { code, output } = await check(address);
    expect(code).not.toBe(0);
    expect(output).toContain('/health');
  });

  it('given the health check answers an error, when the check runs, then it fails with the status', async () => {
    const { code, output } = await check(
      await serve({ ...UP, '/health': { status: 500, body: 'Internal Error' } }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('/health');
    expect(output).toContain('500');
  });

  it('given the home page answers 200 with something that is not the site, when the check runs, then it fails and does not print what it got', async () => {
    const { code, output } = await check(
      await serve({
        ...UP,
        '/': { status: 200, body: 'A parked domain with a secret-looking text' },
      }),
    );
    expect(code).not.toBe(0);
    expect(output).toContain('home page');
    expect(output).not.toContain('parked');
  });

  it('given no address, when the check runs, then it fails before asking anything', async () => {
    const { code } = await check('');
    expect(code).not.toBe(0);
  });
});
