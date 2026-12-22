"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/features/auth/components/AuthProvider";
import {
  accountRequest,
  AccountRequestError,
} from "@/features/auth/lib/client-api";

export function useAccountCollection<T>(path: string, empty: T) {
  const { user, loading: authLoading } = useAuth();
  const [saved, setSaved] = useState<{
    uid: string;
    value: T;
    error: boolean;
  } | null>(null);
  const currentUid = useRef(user?.uid);
  const generation = useRef(0);
  useEffect(() => {
    currentUid.current = user?.uid;
  }, [user?.uid]);
  const reload = useCallback(
    async (signal?: AbortSignal) => {
      if (!user) return;
      const request = ++generation.current;
      try {
        const value = await accountRequest<T>(user, path, { signal });
        if (
          !signal?.aborted &&
          currentUid.current === user.uid &&
          request === generation.current
        )
          setSaved({ uid: user.uid, value, error: false });
      } catch (error) {
        if (
          !signal?.aborted &&
          currentUid.current === user.uid &&
          request === generation.current
        )
          setSaved((old) => ({
            uid: user.uid,
            value:
              error instanceof AccountRequestError &&
              [401, 403].includes(error.status)
                ? empty
                : old?.uid === user.uid
                  ? old.value
                  : empty,
            error: true,
          }));
      }
    },
    [user, path, empty],
  );
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const requests = generation;
    void reload(controller.signal);
    const refresh = () => {
      if (document.visibilityState === "visible")
        void reload(controller.signal);
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("account-data-changed", refresh);
    return () => {
      controller.abort();
      requests.current++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("account-data-changed", refresh);
    };
  }, [user, reload]);
  const visible = saved?.uid === user?.uid ? saved : null;
  return {
    value: visible?.value ?? empty,
    error: visible?.error ?? false,
    loading: authLoading || (!!user && !visible),
    reload,
  };
}
