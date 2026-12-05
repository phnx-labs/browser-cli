import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const chrome = process.env.AGENTS_TEST_CHROME;

test.skipIf(!chrome)('iframes: refs, type, select, click and text reach same-site and cross-site frames; offscreen clicks scroll first', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browser-frames-'));
  try {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, 'testdata/frames-live.ts'), chrome!], {
      env: { ...process.env, AGENTS_HOME: directory, AGENTS_HISTORY_DIR: join(directory, '.history') },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [code, output, error] = await Promise.all([
      child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
    ]);
    expect(error).toBe('');
    expect(code).toBe(0);
    expect(output.trim()).toBe('refs: both frames listed; type, select, click: reached both; text: read both; below the fold: clicked');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);

test.skipIf(!chrome)('text reads open shadow roots in document order, with slots, and --css reads them inside a match', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'browser-shadow-'));
  try {
    const child = Bun.spawn([process.execPath, join(import.meta.dir, 'testdata/shadow-text-live.ts'), chrome!], {
      env: { ...process.env, AGENTS_HOME: directory, AGENTS_HISTORY_DIR: join(directory, '.history') },
      stdout: 'pipe', stderr: 'pipe',
    });
    const [code, output, error] = await Promise.all([
      child.exited, new Response(child.stdout).text(), new Response(child.stderr).text(),
    ]);
    expect(error).toBe('');
    expect(code).toBe(0);
    expect(JSON.parse(output)).toEqual({
      text: 'Messages\nBefore the chat\nLine one\nLine two kept\na  b\n  c\nConversations\nAlice Example\nBob Example 2 unread\nAfter the chat\n\n--- iframe about:srcdoc ---\nInside the frame',
      css: 'Conversations\nAlice Example\nBob Example 2 unread',
      plain: 'Messages\n--\nBefore the chat\n--\nAfter the chat',
    });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);
