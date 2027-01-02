import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MINUTE = 60_000;

/** One person reads the answers before the next search, two or three a minute at most. Phones of one
 *  provider share an address, so this leaves room for about ten people who search at the same moment. */
const PER_ADDRESS = 30;
/** Everybody together: a search by meaning asks two paid services and all nineteen kitab. A guard against a
 *  program that asks from many addresses, far above what people do (61 searches in the last week of 2026). */
const TOGETHER = 60;

/** May this visitor search the kitab by meaning now? Opening a passage or a number costs nothing and is not asked. */
export async function maySearchKitab(): Promise<boolean> {
  const ip = await getClientIp();
  if (ip && !checkRateLimit(`kitab:${ip}`, PER_ADDRESS, MINUTE).ok) return false;
  return checkRateLimit("kitab:together", TOGETHER, MINUTE).ok;
}
