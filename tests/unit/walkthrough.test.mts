import assert from "node:assert/strict";
import { matchesContestSearch } from "../../src/features/contests/lib/search";
import {
  accountRequest,
  AccountRequestError,
} from "../../src/features/auth/lib/client-api";
import type { AccountUser } from "../../src/features/auth/lib/user";

const contest = {
  id: 1,
  event: "Weekly Contest 534",
  host: "leetcode.com",
  href: "https://leetcode.com/contest/weekly-contest-534",
  start: "2027-01-01T00:00:00Z",
  duration: 5400,
};
for (const query of [
  "  LeetCode  ",
  "weekly   534",
  "534 WEEKLY",
  "leetcode.com",
  " \t ",
  "",
]) {
  assert.equal(
    matchesContestSearch(contest, query),
    true,
    `Search should match ${JSON.stringify(query)}`,
  );
}
assert.equal(matchesContestSearch(contest, "weekly 999"), false);
assert.equal(matchesContestSearch(contest, "codeforces"), false);

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const events: string[] = [];
Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: {
    dispatchEvent: (event: Event) => {
      events.push(event.type);
      return true;
    },
  },
});
const user: AccountUser = {
  uid: "sample",
  email: null,
  displayName: null,
  photoURL: null,
  getAccessToken: async () => "fake-local-token",
};
const originalTimeout = AbortSignal.timeout;
try {
  const controller = new AbortController();
  let suppliedSignal: AbortSignal | null | undefined;
  let timeoutMs = 0;
  const deadline = new AbortController();
  AbortSignal.timeout = (ms) => {
    timeoutMs = ms;
    return deadline.signal;
  };
  globalThis.fetch = async (_input, init) => {
    suppliedSignal = init?.signal;
    assert.equal(
      new Headers(init?.headers).get("Authorization"),
      "Bearer fake-local-token",
    );
    assert.equal(init?.cache, "no-store");
    return Response.json({ ids: [1] });
  };
  assert.deepEqual(
    await accountRequest(user, "/api/bookmarks", { signal: controller.signal }),
    { ids: [1] },
  );
  assert.equal(
    timeoutMs,
    20000,
    "Lifecycle cancellation must also have a deadline",
  );
  assert.notEqual(suppliedSignal, controller.signal);
  deadline.abort();
  assert.equal(
    suppliedSignal?.aborted,
    true,
    "The request observes its deadline",
  );
  await accountRequest(user, "/api/bookmarks", { method: "PUT" });
  assert.deepEqual(
    events,
    ["account-data-changed"],
    "Successful writes notify all saved-action lists",
  );
  globalThis.fetch = async () =>
    Response.json({ error: "Sign in again" }, { status: 401 });
  await assert.rejects(
    () => accountRequest(user, "/api/bookmarks"),
    (error: unknown) =>
      error instanceof AccountRequestError && error.status === 401,
  );
  assert.deepEqual(
    events,
    ["account-data-changed"],
    "Failed reads do not publish a write event",
  );
  console.log(
    "Walkthrough regressions passed: trimmed/multiword/domain search, authenticated private requests, composed cancellation/deadlines, status-aware errors and write notifications. No network or emails.",
  );
} finally {
  globalThis.fetch = originalFetch;
  AbortSignal.timeout = originalTimeout;
  if (originalWindow)
    Object.defineProperty(globalThis, "window", originalWindow);
  else Reflect.deleteProperty(globalThis, "window");
}
