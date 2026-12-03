import { describe, expect, it } from 'bun:test';
import * as os from 'node:os';
import * as path from 'node:path';
import { discoverChromiumProfilesAt, chromiumStoreDir, chromiumUserDataDir } from './chromium-discovery.js';

const testdata = path.join(import.meta.dirname, 'testdata', 'comet');

describe('discoverChromiumProfilesAt', () => {
  it('lists one agents-cli profile per Comet profile, pinned to its directory', () => {
    const dir = path.join(testdata, 'valid');
    const result = discoverChromiumProfilesAt('comet', dir);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.profiles).toEqual([
      { browser: 'comet', name: 'comet-work-default', userDataDir: dir, profileDirectory: 'Default', displayName: 'Work' },
      { browser: 'comet', name: 'comet-personal', userDataDir: dir, profileDirectory: 'Profile 1', displayName: 'Personal' },
      { browser: 'comet', name: 'comet-work-profile-2', userDataDir: dir, profileDirectory: 'Profile 2', displayName: 'Work' },
    ]);
  });

  it('fails closed on a profile without a name instead of inventing one', () => {
    expect(discoverChromiumProfilesAt('comet', path.join(testdata, 'malformed'))).toEqual({
      ok: false,
      kind: 'invalid',
      reason: 'comet Local State profile "Default" has no non-empty name',
    });
  });

  it('reports a missing store as not installed', () => {
    const result = discoverChromiumProfilesAt('comet', path.join(testdata, 'nowhere'));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.kind).toBe('not-installed');
  });

  it('honors the AGENTS_COMET_DIR override', () => {
    const previous = process.env.AGENTS_COMET_DIR;
    try {
      process.env.AGENTS_COMET_DIR = '/tmp/comet-override';
      expect(chromiumUserDataDir('comet')).toBe('/tmp/comet-override');
    } finally {
      if (previous === undefined) delete process.env.AGENTS_COMET_DIR;
      else process.env.AGENTS_COMET_DIR = previous;
    }
  });
});

describe('Dia native profiles', () => {
  it('reads Local State from User Data and pins each profile to the root Dia takes as --user-data-dir', () => {
    const root = path.join(import.meta.dirname, 'testdata', 'dia');
    const result = discoverChromiumProfilesAt('dia', root);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.profiles).toEqual([
      { browser: 'dia', name: 'dia-personal', userDataDir: root, profileDirectory: 'Default', displayName: 'Personal' },
      { browser: 'dia', name: 'dia-work', userDataDir: root, profileDirectory: 'Profile 1', displayName: 'Work' },
    ]);
    expect(chromiumStoreDir('dia', root)).toBe(path.join(root, 'User Data'));
    expect(chromiumStoreDir('comet', root)).toBe(root);
  });

  it('finds Dia under Application Support on macOS and nowhere else', () => {
    const previous = process.env.AGENTS_DIA_DIR;
    delete process.env.AGENTS_DIA_DIR;
    try {
      const expected = process.platform === 'darwin'
        ? path.join(os.homedir(), 'Library', 'Application Support', 'Dia')
        : undefined;
      expect(chromiumUserDataDir('dia')).toBe(expected);
    } finally {
      if (previous !== undefined) process.env.AGENTS_DIA_DIR = previous;
    }
  });
});
