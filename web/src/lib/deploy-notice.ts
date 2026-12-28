import type { DeployStatus } from "@/lib/deploy-status";

/** A normal update takes about 10 to 14 minutes. When the "finished" message never arrives, the
 *  notice goes away by itself after this long. */
export const NOTICE_MAX_MS = 30 * 60 * 1000;

/** Should visitors see "the site is being updated"? Only while an update really runs: the old
 *  version keeps working during it, and after a failed update too, so a failure is not their news. */
export function showDeployNotice(status: DeployStatus | null, nowMs: number): boolean {
  if (!status || status.state !== "deploying" || !status.startedAt) return false;
  const age = nowMs - Date.parse(status.startedAt);
  return Number.isFinite(age) && age < NOTICE_MAX_MS;
}
