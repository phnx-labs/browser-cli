import { describe, expect, it } from 'bun:test';
import * as os from 'node:os';

import { findBrowserPath, launchesThroughLaunchServices, launchServicesArgs, storeRelaunchCommand } from './chrome.js';

describe('storeRelaunchCommand', () => {
  it('prints a pasteable command: the macOS app name, with spaced arguments quoted', () => {
    expect(storeRelaunchCommand('dia', 9333, '/Users/me/Library/Application Support/Dia/User Data', 'Profile 1')).toBe(
      "open -a Dia --args --remote-debugging-port=9333 '--user-data-dir=/Users/me/Library/Application Support/Dia/User Data' '--profile-directory=Profile 1'",
    );
    expect(storeRelaunchCommand('chrome', 9222, '/data/chrome')).toBe(
      "open -a 'Google Chrome' --args --remote-debugging-port=9222 --user-data-dir=/data/chrome",
    );
  });
});

describe('findBrowserPath', () => {
  it.skipIf(os.platform() !== 'linux')('says Dia ships on macOS only', () => {
    expect(() => findBrowserPath('dia')).toThrow(
      'Browser "dia" is not available on Linux (Dia ships macOS builds only). Use chrome, chromium, brave, or edge on this platform.',
    );
  });
});

describe('launchServicesArgs', () => {
  it('opens a fresh background instance of the app bundle with the browser arguments', () => {
    expect(launchServicesArgs('/Applications/Dia.app/Contents/MacOS/Dia', ['--remote-debugging-port=9333'])).toEqual([
      '-n', '-g', '-a', '/Applications/Dia.app', '--args', '--remote-debugging-port=9333',
    ]);
    expect(() => launchServicesArgs('/usr/bin/dia', [])).toThrow('Not inside a macOS app bundle: /usr/bin/dia');
  });

  it('applies to Dia on macOS only', () => {
    expect(launchesThroughLaunchServices('dia', 'darwin')).toBe(true);
    expect(launchesThroughLaunchServices('chrome', 'darwin')).toBe(false);
    expect(launchesThroughLaunchServices('dia', 'linux')).toBe(false);
  });
});
