import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BrowserService } from '../service.js';
import { CDPClient } from '../cdp.js';

const directory = process.env.AGENTS_HOME!;
const browser = Bun.spawn([
  process.argv[2]!, '--headless', '--remote-debugging-port=0',
  `--user-data-dir=${join(directory, 'chrome')}`, 'about:blank',
], { stdout: 'ignore', stderr: 'ignore' });
const cdp = new CDPClient();
const deadline = setTimeout(() => { browser.kill(); process.exit(2); }, 20_000);

try {
  let address = '';
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const [port, endpoint] = (await readFile(join(directory, 'chrome/DevToolsActivePort'), 'utf8')).trim().split('\n');
      address = `ws://127.0.0.1:${port}${endpoint}`;
      break;
    } catch { await Bun.sleep(50); }
  }
  assert.ok(address, 'Chromium must expose its real CDP endpoint');
  await cdp.connect(address);
  const url = `file://${join(import.meta.dir, 'shadow-text.html')}`;
  const { targetId } = await cdp.send('Target.createTarget', { url }) as { targetId: string };
  const key = 'shadow@endpoint-0';
  const task = { id: 'shadow', name: 'shadow', profile: key, tabs: { a: targetId },
    currentTabId: 'a', createdAt: Date.now(), lastActionAt: Date.now(), pid: browser.pid };
  const service = new BrowserService();
  (service as any).connections.set(key, { cdp, backend: 'cdp', browserType: 'chrome', key,
    profile: 'shadow', pid: browser.pid, tasks: new Map([['shadow', task]]), sessionCache: new Map() });

  let text = '';
  for (let attempt = 0; attempt < 100 && !text.includes('Inside the frame'); attempt++) {
    text = await service.text('shadow', undefined).catch(() => '');
    await Bun.sleep(25);
  }
  const body = (read: string) => read.slice(`Shadow chat — ${url}\n\n`.length);
  console.log(JSON.stringify({
    text: body(text),
    css: body(await service.text('shadow', undefined, { css: 'chat-list' })),
    plain: body(await service.text('shadow', undefined, { css: 'h1, p' })),
  }));
} finally {
  clearTimeout(deadline);
  await cdp.close();
  browser.kill();
  await browser.exited;
}
