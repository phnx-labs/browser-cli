import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseDebugPortFromCommandLine } from './chrome.js';

const chrome = process.env.AGENTS_TEST_CHROME;

test('a store holder\'s debug port is read off its command line', () => {
  const dia = '/Applications/Dia.app/Contents/MacOS/Dia --remote-debugging-port=9335 --user-data-dir=/Users/a/Library/Application Support/Dia';
  expect(parseDebugPortFromCommandLine(dia)).toBe(9335);
  expect(parseDebugPortFromCommandLine('chrome --remote-debugging-port 9400 --foo')).toBe(9400);
  expect(parseDebugPortFromCommandLine('chrome --remote-debugging-port=0')).toBeNull();
  expect(parseDebugPortFromCommandLine('chrome --remote-debugging-pipe')).toBeNull();
  expect(parseDebugPortFromCommandLine('/Applications/Dia.app/Contents/MacOS/Dia')).toBeNull();
});

test.skipIf(!chrome)('a store-pinned profile opens tabs only in its own loaded profile', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browser-profile-context-'));
  try {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, 'testdata/profile-context-live.ts'), chrome!], {
      env: { ...process.env, AGENTS_HOME: directory, AGENTS_HISTORY_DIR: join(directory, '.history') },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [code, output, error] = await Promise.all([
      child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
    ]);
    expect(error).toBe('');
    expect(code).toBe(0);
    expect(output.trim()).toBe('holder port: followed; default: tab opened; unloaded profile: refused; probes closed; openFrom: same context, no opener; restore: pinned');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);
