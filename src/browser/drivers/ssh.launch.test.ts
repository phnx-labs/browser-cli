import { describe, expect, it } from 'bun:test';

import { buildLaunchCmd } from './ssh.js';

describe('buildLaunchCmd on a macOS remote', () => {
  it('starts Dia through LaunchServices so it runs in the GUI session with the Keychain', () => {
    expect(buildLaunchCmd('posix', 'dia', 9333)).toMatch(
      /^lsof -nP -iTCP:9333 -sTCP:LISTEN >\/dev\/null 2>&1 \|\| open -n -g -a \/Applications\/Dia\.app --args --remote-debugging-port=9333 /,
    );
  });

  it('spawns other browsers directly', () => {
    expect(buildLaunchCmd('posix', 'comet', 9333)).toMatch(/\|\| \/Applications\/Comet\.app\/Contents\/MacOS\/Comet --remote-debugging-port=9333 /);
  });
});

describe('buildLaunchCmd when the port is already served', () => {
  it('leaves the browser serving it alone instead of starting a second one', async () => {
    const { spawnSync } = await import('node:child_process');
    const net = await import('node:net');
    const server = net.createServer().listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    try {
      const command = buildLaunchCmd('posix', 'custom', port, '/bin/echo').replace('</dev/null >/dev/null 2>&1 &', '');
      expect(spawnSync('sh', ['-c', command], { encoding: 'utf8' }).stdout).toBe('');
    } finally {
      server.close();
    }
  });
});
