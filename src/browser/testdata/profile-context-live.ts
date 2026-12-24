import { strict as assert } from 'node:assert';
import { join } from 'node:path';
import { CDPClient } from '../cdp.js';
import { createServer } from 'node:net';
import { storeHolderPort } from '../drivers/local.js';
import { ProfileContexts } from '../profile-context.js';
import { createProfile } from '../profiles.js';
import { BrowserService } from '../service.js';
import { connectionKey } from '../types.js';

const directory = process.env.AGENTS_HOME!;
const store = join(directory, 'chrome');
const fixed = await new Promise<number>((resolve) => {
  const server = createServer().listen(0, '127.0.0.1', () => {
    const { port } = server.address() as { port: number };
    server.close(() => resolve(port));
  });
});
const browser = Bun.spawn([
  process.argv[2]!, '--headless', `--remote-debugging-port=${fixed}`, `--user-data-dir=${store}`, 'about:blank',
], { stdout: 'ignore', stderr: 'ignore' });
const cdp = new CDPClient();
const deadline = setTimeout(() => { browser.kill(); process.exit(2); }, 20_000);
try {
  let address = '';
  for (let attempt = 0; attempt < 100 && !address; attempt++) {
    try {
      address = ((await (await fetch(`http://127.0.0.1:${fixed}/json/version`)).json()) as { webSocketDebuggerUrl: string }).webSocketDebuggerUrl;
    } catch { await Bun.sleep(50); }
  }
  assert.ok(address, 'Chromium must expose its real CDP endpoint');
  const pinned = { name: 'pinned', browser: 'chrome', userDataDir: store, profileDirectory: 'Profile 7', endpoints: ['cdp://127.0.0.1:1'] };
  assert.equal(storeHolderPort(pinned as never), fixed, 'a profile pinned to the store attaches to the port its holder serves');
  await cdp.connect(address);
  const count = async () => ((await cdp.send('Target.getTargets')) as { targetInfos: Array<{ type: string }> })
    .targetInfos.filter((t) => t.type === 'page').length;
  const settled = async (want: number) => {
    for (let attempt = 0; attempt < 40 && (await count()) !== want; attempt++) await Bun.sleep(50);
    return count();
  };
  const before = await count();
  const own = await new ProfileContexts(cdp, join(store, 'Default')).createTab('about:blank');
  assert.ok(own, 'the loaded Default profile gets a tab');
  assert.equal(await settled(before + 1), before + 1, 'the probe tab is closed, only the task tab stays');
  const other = await new ProfileContexts(cdp, join(store, 'Profile 7')).createTab('about:blank');
  assert.equal(other, null, 'a profile the browser has not loaded gets no tab');
  assert.equal(await settled(before + 1), before + 1, 'a failed lookup leaves no tab behind');
  const { browserContextId } = await cdp.send('Target.createBrowserContext') as { browserContextId: string };
  const { targetId: source } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId }) as { targetId: string };
  const sibling = await (new ProfileContexts(cdp, join(store, 'Default')) as any).openFrom(browserContextId) as string;
  const contextOf = async (id: string) => ((await cdp.send('Target.getTargets')) as { targetInfos: Array<{ targetId: string; browserContextId?: string; url: string }> })
    .targetInfos.find((t) => t.targetId === id);
  const landed = await contextOf(sibling);
  assert.equal(landed?.browserContextId, browserContextId, 'window.open from a page of the context opens the tab in that context');
  assert.match(landed!.url, /^about:blank#browser-cli-/);
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: sibling, flatten: true }) as { sessionId: string };
  const opener = await cdp.send('Runtime.evaluate', { expression: 'window.opener === null', returnByValue: true }, sessionId) as { result: { value: boolean } };
  assert.equal(opener.result.value, true, 'the task tab holds no handle to the page that opened it');
  await cdp.send('Target.closeTarget', { targetId: sibling });
  await cdp.send('Target.closeTarget', { targetId: source });
  await createProfile({ name: 'pinned-restore', browser: 'chrome', endpoints: [`cdp://127.0.0.1:${fixed + 1}`], userDataDir: store, profileDirectory: 'Default' } as never);
  const restored = await (new BrowserService() as any).attachRunningProfile(connectionKey('pinned-restore' as never, 'endpoint-0' as never), new Map());
  assert.equal(restored?.port, fixed, 'a restored connection attaches to the store holder, not its declared 127.0.0.1 port');
  assert.ok(restored?.storeProfile, 'a restored 127.0.0.1 connection keeps its profile pinning');
  restored.cdp.close();
  console.log('holder port: followed; default: tab opened; unloaded profile: refused; probes closed; openFrom: same context, no opener; restore: pinned');
} finally {
  clearTimeout(deadline);
  cdp.close?.();
  browser.kill();
}
