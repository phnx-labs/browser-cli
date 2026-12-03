/**
 * Read-only discovery of a Chromium-family browser's own profiles from `Local State`'s
 * `profile.info_cache`, one profile per directory, so owner and agents share one window per profile.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { BrowserType } from './types.js';

export interface ChromiumNativeProfile {
  browser: BrowserType;
  /** The agents-cli profile name: `<browser>-<display-name-slug>`. */
  name: string;
  /** The browser's user-data dir (its own, never a cache dir). */
  userDataDir: string;
  /** Profile directory basename inside the user-data dir. Authoritative id. */
  profileDirectory: string;
  /** Display-only name from Local State. */
  displayName: string;
}

export type ChromiumDiscoveryResult =
  | { ok: true; profiles: ChromiumNativeProfile[]; userDataDir: string }
  | { ok: false; kind: 'unsupported' | 'not-installed' | 'invalid'; reason: string };

/** Browsers whose native profiles are discovered, their user-data dir per platform, and the env var that points tests at another. */
const NATIVE_CHROMIUM: Partial<Record<BrowserType, { darwin?: string[]; win32?: string[]; envOverride: string }>> = {
  comet: { darwin: ['Comet'], win32: ['Comet', 'User Data'], envOverride: 'AGENTS_COMET_DIR' },
  dia: { darwin: ['Dia'], envOverride: 'AGENTS_DIA_DIR' },
};

/** Dia takes `--user-data-dir` as its app folder and keeps the Chromium store in `User Data` under it. */
export function chromiumStoreDir(browser: BrowserType, userDataDir: string): string {
  return browser === 'dia' ? path.join(userDataDir, 'User Data') : userDataDir;
}

/** The `--user-data-dir` of the browser's own store on this platform, or undefined where it does not ship. */
export function chromiumUserDataDir(browser: BrowserType): string | undefined {
  const entry = NATIVE_CHROMIUM[browser];
  if (!entry) return undefined;
  const override = process.env[entry.envOverride];
  if (override) return path.resolve(override);
  if (process.platform === 'darwin' && entry.darwin) {
    return path.join(os.homedir(), 'Library', 'Application Support', ...entry.darwin);
  }
  if (process.platform === 'win32' && entry.win32) {
    const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local');
    return path.join(local, ...entry.win32);
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function discoverChromiumProfilesAt(browser: BrowserType, userDataDir: string): ChromiumDiscoveryResult {
  const localState = path.join(chromiumStoreDir(browser, userDataDir), 'Local State');
  if (!fs.existsSync(localState)) {
    return { ok: false, kind: 'not-installed', reason: `${browser} Local State not found: ${localState}` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(localState, 'utf8'));
  } catch (error) {
    return {
      ok: false,
      kind: 'invalid',
      reason: error instanceof SyntaxError
        ? `${browser} Local State is not valid JSON`
        : `Cannot read ${browser} Local State: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
  if (!isRecord(parsed) || !isRecord(parsed.profile) || !isRecord(parsed.profile.info_cache)) {
    return { ok: false, kind: 'invalid', reason: `${browser} Local State has no profile.info_cache map` };
  }
  const rows: ChromiumNativeProfile[] = [];
  for (const [profileDirectory, value] of Object.entries(parsed.profile.info_cache)) {
    if (!isRecord(value) || typeof value.name !== 'string' || value.name.trim() === '') {
      return { ok: false, kind: 'invalid', reason: `${browser} Local State profile ${JSON.stringify(profileDirectory)} has no non-empty name` };
    }
    rows.push({
      browser,
      name: `${browser}-${slugify(value.name) || 'profile'}`,
      userDataDir,
      profileDirectory,
      displayName: value.name,
    });
  }
  // Two profiles with the same display name stay distinct by their directory.
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);
  return {
    ok: true,
    userDataDir,
    profiles: rows.map((row) =>
      (counts.get(row.name) ?? 0) > 1 ? { ...row, name: `${row.name}-${slugify(row.profileDirectory)}` } : row,
    ),
  };
}

export function discoverChromiumProfiles(browser: BrowserType): ChromiumDiscoveryResult {
  const userDataDir = chromiumUserDataDir(browser);
  if (!userDataDir) {
    return { ok: false, kind: 'unsupported', reason: `${browser} profiles are not discovered on this platform` };
  }
  return discoverChromiumProfilesAt(browser, userDataDir);
}

/** Every browser whose native profiles agents-cli discovers on this platform. */
export function discoverableChromiumBrowsers(): BrowserType[] {
  return (Object.keys(NATIVE_CHROMIUM) as BrowserType[]).filter((browser) => chromiumUserDataDir(browser) !== undefined);
}
