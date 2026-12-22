import type { Contest } from "@/features/contests/types";
import { getPlatform } from "@/features/contests/lib/platforms";

/** Treat pasted spaces and multiword queries consistently in results and calendar. */
export function matchesContestSearch(contest: Contest, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const text =
    `${contest.event} ${contest.host} ${getPlatform(contest.host).name}`.toLowerCase();
  return terms.every((term) => text.includes(term));
}
