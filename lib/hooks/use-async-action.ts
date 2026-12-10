"use client";

import { useCallback, useState } from "react";

export function useAsyncAction() {
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setErrorMsg(null);
    setStatusMsg(null);
  }, []);

  const run = useCallback(
    async <T extends { ok: boolean; error?: string }>(
      action: () => Promise<T>,
      options: {
        fallbackError: string;
        successMessage?: string | ((result: Extract<T, { ok: true }>) => string);
      },
    ): Promise<T | null> => {
      setPending(true);
      setErrorMsg(null);
      setStatusMsg(null);
      try {
        const result = await action();
        if (!result.ok) {
          setErrorMsg(result.error ?? options.fallbackError);
          return result;
        }
        if (options.successMessage) {
          setStatusMsg(
            typeof options.successMessage === "function"
              ? options.successMessage(result as Extract<T, { ok: true }>)
              : options.successMessage,
          );
        }
        return result;
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : options.fallbackError);
        return null;
      } finally {
        setPending(false);
      }
    },
    [],
  );

  return {
    pending,
    errorMsg,
    statusMsg,
    setErrorMsg,
    setStatusMsg,
    clearMessages,
    run,
  };
}
