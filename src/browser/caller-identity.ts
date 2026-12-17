/**
 * Who ran `browser`, captured in the CLI and forwarded to the shared daemon. One source wins
 * whole: the inherited `BROWSER_CONTEXT_FD` session, else the environment, else the generic `user`.
 */
import { loadContext } from '../runtime/context.js';
import { resolveActor } from '../runtime/actor.js';

export interface CallerIdentity {
  actor: string;
  launchId?: string;
  sessionId?: string;
}

function harnessSessionId(env: NodeJS.ProcessEnv): string | undefined {
  return env.CODEX_THREAD_ID || env.CLAUDE_CODE_SESSION_ID || env.CLAUDE_SESSION_ID || undefined;
}

function agentsSessionId(env: NodeJS.ProcessEnv): string | undefined {
  return env.AGENTS_SESSION_ID || env.AGENT_SESSION_ID || undefined;
}

/**
 * Agents' launch id names the session the launcher started. A harness whose own session differs
 * was started under it by another agent, and sharing the parent's launch id would hand it every
 * sibling's tasks (#122).
 */
function envLaunchId(env: NodeJS.ProcessEnv): string | undefined {
  const harness = harnessSessionId(env);
  const launched = agentsSessionId(env);
  if (harness && launched && harness !== launched) return undefined;
  return env.AGENT_LAUNCH_ID || undefined;
}

export function resolveCallerIdentity(env: NodeJS.ProcessEnv = process.env): CallerIdentity {
  const session = loadContext(env)?.session;
  const sessionId = session ? session.sessionId : harnessSessionId(env) || agentsSessionId(env) || env.AGENTS_RUN_ID || undefined;
  const launchId = session ? session.launchId : envLaunchId(env);
  return {
    actor: resolveActor(env).id,
    ...(sessionId ? { sessionId } : {}),
    ...(launchId ? { launchId } : {}),
  };
}

/**
 * The identity env a `--device` dispatch forwards so the hub stamps the same caller; a blank one
 * would match any no-identity task and could close another's browser. Absent ids are omitted.
 */
export function callerIdentityEnv(caller: CallerIdentity): Record<string, string> {
  const env: Record<string, string> = { AGENTS_ACTOR: caller.actor };
  if (caller.sessionId) env.AGENT_SESSION_ID = caller.sessionId;
  if (caller.launchId) env.AGENT_LAUNCH_ID = caller.launchId;
  return env;
}

/**
 * True when a live task belongs to this caller by sessionId or launchId. A task with no recorded
 * identity never matches a caller that has one.
 */
export function taskMatchesCaller(
  task: { sessionId?: string; launchId?: string },
  caller: { sessionId?: string; launchId?: string },
): boolean {
  if (caller.sessionId && task.sessionId && caller.sessionId === task.sessionId) return true;
  if (caller.launchId && task.launchId && caller.launchId === task.launchId) return true;
  return false;
}
