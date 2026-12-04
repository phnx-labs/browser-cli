import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chrome = process.env.AGENTS_TEST_CHROME;

test.skipIf(!chrome)('native Arc click, type and Enter behave like real input on the pages that break a value setter', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browser-arc-dom-'));
  try {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, 'testdata/arc-dom-live.ts'), chrome!], {
      env: { ...process.env, AGENTS_HOME: directory },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [code, output, error] = await Promise.all([
      child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
    ]);
    expect(error).toBe('');
    expect(code).toBe(0);
    expect(output.trim()).toBe('arc page expressions: ok');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 60_000);
