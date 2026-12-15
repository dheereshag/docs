async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches historical USD->INR exchange rate using a chained keyless API pipeline:
 * 1. Fawazahmed0 Currency API via jsDelivr CDN (high-precision daily historical including weekends)
 * 2. Fawazahmed0 Currency API via Cloudflare Pages mirror
 * 3. Frankfurter (ECB reference rate fallback)
 */
export async function fetchHistoricalExchangeRate(dateStr: string): Promise<number> {
  const providers: Array<{ name: string; fetchRate: () => Promise<number | null> }> = [
    {
      name: "Currency API (jsDelivr)",
      fetchRate: async () => {
        const data = (await fetchJsonWithTimeout(
          `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/usd.json`,
        )) as { usd?: { inr?: unknown } };
        const rate = Number(data?.usd?.inr);
        return Number.isFinite(rate) && rate > 0 ? rate : null;
      },
    },
    {
      name: "Currency API (Cloudflare Pages)",
      fetchRate: async () => {
        const data = (await fetchJsonWithTimeout(
          `https://${dateStr}.currency-api.pages.dev/v1/currencies/usd.json`,
        )) as { usd?: { inr?: unknown } };
        const rate = Number(data?.usd?.inr);
        return Number.isFinite(rate) && rate > 0 ? rate : null;
      },
    },
    {
      name: "Frankfurter (ECB)",
      fetchRate: async () => {
        const data = (await fetchJsonWithTimeout(
          `https://api.frankfurter.dev/v1/${dateStr}?base=USD&symbols=INR`,
        )) as { rates?: { INR?: unknown } };
        const rate = Number(data?.rates?.INR);
        return Number.isFinite(rate) && rate > 0 ? rate : null;
      },
    },
  ];

  const failures: string[] = [];
  for (const provider of providers) {
    try {
      const rate = await provider.fetchRate();
      if (rate !== null) {
        return rate;
      }
      failures.push(`${provider.name}: invalid INR rate`);
    } catch (err) {
      failures.push(`${provider.name}: ${err instanceof Error ? err.message : "request failed"}`);
    }
  }

  throw new Error(`Unable to fetch USD/INR exchange rate for ${dateStr}. (${failures.join("; ")})`);
}
