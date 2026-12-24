import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'yaml';
import { resolveBrowserTarget } from './resolve-target.js';

const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-resolve-target-'));
const HERE = 'here-box';
const saved = {
  home: process.env.AGENTS_HOME,
  history: process.env.AGENTS_HISTORY_DIR,
  machine: process.env.AGENTS_SYNC_MACHINE_ID,
  devices: process.env.AGENTS_DEVICES_DIR,
};

beforeAll(() => {
  process.env.AGENTS_HOME = HOME;
  process.env.AGENTS_HISTORY_DIR = path.join(HOME, '.history');
  process.env.AGENTS_SYNC_MACHINE_ID = HERE;
  delete process.env.AGENTS_DEVICES_DIR;
});

afterAll(() => {
  for (const [key, value] of [
    ['AGENTS_HOME', saved.home],
    ['AGENTS_HISTORY_DIR', saved.history],
    ['AGENTS_SYNC_MACHINE_ID', saved.machine],
    ['AGENTS_DEVICES_DIR', saved.devices],
  ] as const) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  fs.rmSync(HOME, { recursive: true, force: true });
});

describe('resolveBrowserTarget', () => {
  it('keeps the profile directory of a profile pinned to a Chromium store', () => {
    const file = path.join(HOME, 'devices', HERE, 'agents.yaml');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      yaml.stringify({
        browser: {
          'dia-gmail': {
            browser: 'dia',
            endpoints: ['cdp://127.0.0.1:9338'],
            userDataDir: '/Users/o/Library/Application Support/Dia',
            profileDirectory: 'Profile 2',
          },
        },
      }),
    );
    const routed = resolveBrowserTarget('dia-gmail');
    expect(routed.local).toBe(true);
    if (!routed.local) return;
    expect(routed.profile.userDataDir).toBe('/Users/o/Library/Application Support/Dia');
    expect(routed.profile.profileDirectory).toBe('Profile 2');
  });
});
