import {
  getNetworkType,
  isSupportedNetwork,
  type NetworkType,
} from "@gearbox-protocol/sdk/onchain";

type FetchFn = typeof fetch;

/** Networks the rpc-proxy serves; any other path is a 404 without CORS headers */
const SHADOWED_NETWORKS: ReadonlySet<NetworkType> = new Set<NetworkType>([
  "Mainnet",
  "Monad",
  "Plasma",
  "Etherlink",
]);

const SHADOW_TIMEOUT_MS = 10_000;

/**
 * A `fetch` for viem's http transport that also posts a copy of every JSON-RPC
 * body to the rpc-proxy at `NEXT_PUBLIC_SHADOW_RPC_URL`
 * (`https://host/{projectId}`), so the proxy's rules can be judged against real
 * traffic. The provider's answer is returned untouched.
 *
 * @returns `undefined` when shadowing is off or the proxy does not serve the chain
 */
export function shadowFetchFn(chainId: number): FetchFn | undefined {
  const base = process.env.NEXT_PUBLIC_SHADOW_RPC_URL?.replace(/\/+$/, "");
  if (!base || !isSupportedNetwork(chainId)) return undefined;

  const network = getNetworkType(chainId);
  if (!SHADOWED_NETWORKS.has(network)) return undefined;
  const url = `${base}/${network}`;

  return (input, init) => {
    // a custom RPC may already be the proxy itself
    const isProxy = String(input).startsWith(base);
    if (!isProxy && typeof init?.body === "string") {
      void shadow(url, network, init.body);
    }
    return fetch(input, init);
  };
}

async function shadow(
  url: string,
  network: NetworkType,
  body: string
): Promise<void> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(SHADOW_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.warn(`rpc shadow: ${network} answered ${res.status}`);
      return;
    }
    const { error } = await res.json();
    if (error?.data?.verdict === "denied") {
      console.warn(
        `rpc shadow: denied on ${network}, request ${error.data.requestId}`,
        JSON.parse(body)
      );
    }
  } catch {
    // the copy must never affect the app
  }
}
