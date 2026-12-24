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

/**
 * One browser serves every profile of its store; `Target.createTarget` reaches only the active
 * window's profile, so a loaded profile's context is found by a probe tab's chrome://version.
 */
export class ProfileContexts {
  private readonly paths = new Map<string, string>();

  constructor(
    private readonly cdp: CDPClient,
    private readonly profileDir: string,
  ) {}

  async createTab(url: string): Promise<{ targetId: string } | null> {
    const wanted = realPath(this.profileDir);
    const { defaultBrowserContextId } = (await this.cdp.send('Target.getBrowserContexts')) as {
      defaultBrowserContextId?: string;
    };
    const pages = await this.pages();
    const contexts = [...new Set(pages.map((page) => page.browserContextId).filter((id): id is string => !!id))];
    if (defaultBrowserContextId && !contexts.includes(defaultBrowserContextId)) contexts.unshift(defaultBrowserContextId);
    contexts.sort((a, b) => Number(b === defaultBrowserContextId) - Number(a === defaultBrowserContextId));
    for (const context of contexts) {
      const known = this.paths.get(context) ?? (await this.probe(context, context === defaultBrowserContextId));
      if (known !== wanted) continue;
      if (context === defaultBrowserContextId) {
        return (await this.cdp.send('Target.createTarget', { url })) as { targetId: string };
      }
      return { targetId: await this.openFrom(context, url) };
    }
    return null;
  }

  private async pages(): Promise<PageTarget[]> {
    const { targetInfos } = (await this.cdp.send('Target.getTargets')) as { targetInfos: PageTarget[] };
    return targetInfos.filter((target) => target.type === 'page');
  }

  private async probe(context: string, isDefault: boolean): Promise<string | undefined> {
    let targetId: string;
    try {
      targetId = isDefault
        ? ((await this.cdp.send('Target.createTarget', { url: 'about:blank', background: true })) as { targetId: string }).targetId
        : await this.openFrom(context, 'about:blank');
    } catch {
      return undefined;
    }
    try {
      const { sessionId } = (await this.cdp.send('Target.attachToTarget', { targetId, flatten: true })) as { sessionId: string };
      await this.cdp.send('Page.navigate', { url: 'chrome://version' }, sessionId);
      for (let attempt = 0; attempt < 40; attempt++) {
        const read = (await this.cdp.send(
          'Runtime.evaluate',
          { expression: "document.getElementById('profile_path')?.innerText ?? ''", returnByValue: true },
          sessionId,
        )) as { result?: { value?: string } };
        const value = read.result?.value?.trim();
        if (value) {
          const resolved = realPath(value);
          this.paths.set(context, resolved);
          return resolved;
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      return undefined;
    } finally {
      await this.cdp.send('Target.closeTarget', { targetId }).catch(() => undefined);
    }
  }

  private async openFrom(context: string, url: string): Promise<string> {
    const source = (await this.pages()).find((page) => page.browserContextId === context);
    if (!source) throw new Error(`No page is open in browser context ${context}`);
    const marker = `about:blank#browser-cli-${Math.random().toString(36).slice(2)}`;
    const { sessionId } = (await this.cdp.send('Target.attachToTarget', { targetId: source.targetId, flatten: true })) as {
      sessionId: string;
    };
    try {
      await this.cdp.send(
        'Runtime.evaluate',
        { expression: `void window.open(${JSON.stringify(marker)}, '_blank')`, userGesture: true },
        sessionId,
      );
    } finally {
      await this.cdp.send('Target.detachFromTarget', { sessionId }).catch(() => undefined);
    }
    for (let attempt = 0; attempt < 60; attempt++) {
      const opened = (await this.pages()).find((page) => page.url === marker && page.browserContextId === context);
      if (opened) {
        if (url !== 'about:blank') {
          const attached = (await this.cdp.send('Target.attachToTarget', { targetId: opened.targetId, flatten: true })) as {
            sessionId: string;
          };
          await this.cdp.send('Page.navigate', { url }, attached.sessionId);
          await this.cdp.send('Target.detachFromTarget', { sessionId: attached.sessionId }).catch(() => undefined);
        }
        return opened.targetId;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error(`The tab opened in browser context ${context} never appeared`);
  }
}
