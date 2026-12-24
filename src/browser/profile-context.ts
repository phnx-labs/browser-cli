import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CDPClient } from './cdp.js';

interface PageTarget {
  targetId: string;
  type: string;
  url: string;
  browserContextId?: string;
}

function realPath(dir: string): string {
  try {
    return fs.realpathSync(dir);
  } catch {
    return path.resolve(dir);
  }
}

function within<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not answer within ${ms} ms`)), ms);
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class ProfileNotOpenError extends Error {
  readonly code = 'PROFILE_NOT_OPEN';
  constructor(profile: string, label: string, browser: string) {
    const app = browser.charAt(0).toUpperCase() + browser.slice(1);
    super(
      `${label} (${profile}) is not open in the running ${app}, so browser cannot open a tab in it. ` +
        `Open that profile once in ${app} (Window menu, then the profile's name), then retry.`,
    );
    this.name = 'ProfileNotOpenError';
  }
}

export class ProfileContexts {
  private readonly paths = new Map<string, string>();

  constructor(
    private readonly cdp: CDPClient,
    private readonly profileDir: string,
  ) {}

  async contextId(): Promise<string | null> {
    const wanted = realPath(this.profileDir);
    const { defaultBrowserContextId } = (await this.cdp.send('Target.getBrowserContexts')) as {
      defaultBrowserContextId?: string;
    };
    const contexts = [...new Set((await this.pages()).map((page) => page.browserContextId).filter((id): id is string => !!id))];
    if (defaultBrowserContextId && !contexts.includes(defaultBrowserContextId)) contexts.unshift(defaultBrowserContextId);
    for (const context of contexts) {
      if (this.paths.get(context) === wanted) return context;
    }
    for (const context of contexts) {
      if (this.paths.has(context)) continue;
      if ((await this.probe(context)) === wanted) return context;
    }
    return null;
  }

  async createTab(url: string): Promise<{ targetId: string } | null> {
    const context = await this.contextId();
    return context ? { targetId: await this.openIn(context, url, false) } : null;
  }

  private async pages(): Promise<PageTarget[]> {
    const { targetInfos } = (await this.cdp.send('Target.getTargets')) as { targetInfos: PageTarget[] };
    return targetInfos.filter((target) => target.type === 'page');
  }

  private async contextOf(targetId: string): Promise<string | undefined> {
    return (await this.pages()).find((page) => page.targetId === targetId)?.browserContextId;
  }

  private async close(targetId: string): Promise<void> {
    await this.cdp.send('Target.closeTarget', { targetId }).catch(() => undefined);
  }

  private async probe(context: string): Promise<string | undefined> {
    let targetId: string;
    try {
      targetId = await this.openIn(context, 'about:blank', true);
    } catch {
      return undefined;
    }
    try {
      const { sessionId } = (await this.cdp.send('Target.attachToTarget', { targetId, flatten: true })) as { sessionId: string };
      await this.cdp.send('Page.navigate', { url: 'chrome://version' }, sessionId);
      for (let attempt = 0; attempt < 40; attempt++) {
        const read = (await within(
          this.cdp.send('Runtime.evaluate', { expression: "document.getElementById('profile_path')?.innerText ?? ''", returnByValue: true }, sessionId),
          2000,
          'chrome://version',
        )) as { result?: { value?: string } };
        const value = read.result?.value?.trim();
        if (value) {
          const resolved = realPath(value);
          this.paths.set(context, resolved);
          return resolved;
        }
        await sleep(50);
      }
      return undefined;
    } catch {
      return undefined;
    } finally {
      await this.close(targetId);
    }
  }

  private async openIn(context: string, url: string, background: boolean): Promise<string> {
    let created: string | undefined;
    try {
      created = ((await this.cdp.send('Target.createTarget', { url: 'about:blank', browserContextId: context, background })) as { targetId: string }).targetId;
    } catch {
      created = undefined;
    }
    if (created && (await this.contextOf(created)) !== context) {
      await this.close(created);
      created = undefined;
    }
    const opened = created ?? (await this.openFrom(context));
    if (url === 'about:blank') return opened;
    try {
      const { sessionId } = (await this.cdp.send('Target.attachToTarget', { targetId: opened, flatten: true })) as { sessionId: string };
      await this.cdp.send('Page.navigate', { url }, sessionId);
      await this.cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
      return opened;
    } catch (error) {
      await this.close(opened);
      throw error;
    }
  }

  private async openFrom(context: string): Promise<string> {
    const markers: string[] = [];
    const deadline = Date.now() + 10_000;
    for (const source of (await this.pages()).filter((page) => page.browserContextId === context)) {
      if (Date.now() > deadline) break;
      const marker = `about:blank#browser-cli-${Math.random().toString(36).slice(2)}`;
      markers.push(marker);
      let sessionId: string | undefined;
      try {
        sessionId = ((await this.cdp.send('Target.attachToTarget', { targetId: source.targetId, flatten: true })) as { sessionId: string }).sessionId;
        await within(
          this.cdp.send('Runtime.evaluate', { expression: `void window.open(${JSON.stringify(marker)}, '_blank', 'noopener')`, userGesture: true }, sessionId),
          2000,
          'window.open',
        );
      } catch {
        continue;
      } finally {
        if (sessionId) await this.cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
      }
      const opened = await this.awaitMarker(context, marker, 60);
      if (opened) {
        await this.closeMarkers(markers.slice(0, -1));
        return opened;
      }
    }
    await this.closeMarkers(markers);
    throw new Error(`No page in browser context ${context} could open a tab`);
  }

  private async closeMarkers(markers: string[]): Promise<void> {
    if (markers.length === 0) return;
    for (const page of await this.pages()) {
      if (markers.includes(page.url)) await this.close(page.targetId);
    }
  }

  private async awaitMarker(context: string, marker: string, attempts: number): Promise<string | undefined> {
    for (let attempt = 0; attempt < attempts; attempt++) {
      const opened = (await this.pages()).find((page) => page.url === marker && page.browserContextId === context);
      if (opened) return opened.targetId;
      if (attempt < attempts - 1) await sleep(50);
    }
    return undefined;
  }
}
