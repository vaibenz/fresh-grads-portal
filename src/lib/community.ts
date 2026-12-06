import "server-only";
import { one } from "./db";
import { sgMonth } from "./rules";

export async function hasPass(userId: string): Promise<boolean> {
  return !!(await one("SELECT 1 AS x FROM community_passes WHERE user_id = ? AND month = ?", [userId, sgMonth()]));
}
