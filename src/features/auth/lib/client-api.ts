import type { AccountUser } from "@/features/auth/lib/user";

export class AccountRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export async function accountRequest<T>(
  user: AccountUser,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    cache: "no-store",
    signal: options.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(20000)])
      : AbortSignal.timeout(20000),
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
      Authorization: `Bearer ${await user.getAccessToken()}`,
    },
  });
  const data = await response.json();
  if (!response.ok)
    throw new AccountRequestError(
      data.error || "The request failed. Please try again.",
      response.status,
    );
  if (options.method && !["GET", "HEAD"].includes(options.method))
    window.dispatchEvent(new Event("account-data-changed"));
  return data as T;
}
