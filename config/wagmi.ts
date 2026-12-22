import { chains as sdkChains } from "@gearbox-protocol/sdk/onchain";
import {
  ArchiveTransport,
  chunkedLogsTransport,
} from "@gearbox-protocol/sdk/permissionless";
import { getDefaultConfig } from "connectkit";
import { Chain, defineChain, Transport } from "viem";
import { createConfig, http } from "wagmi";
import {
  arbitrum,
  avalanche,
  base,
  berachain,
  bsc,
  etherlink,
  hemi,
  mainnet,
  optimism,
  plasma,
  monad as viemMonad,
  worldchain,
} from "wagmi/chains";
import { getCustomRpcUrl } from "./custom-rpc";
import { shadowFetchFn } from "./shadow-rpc";
// import { safe, walletConnect } from "wagmi/connectors";

const monad = defineChain({
  ...viemMonad,
  rpcUrls: {
    default: {
      http: [
        "https://permissionless-staging.gearbox.foundation/api/proxy/rpc/143",
      ],
    },
  },
  blockExplorers: {
    default: {
      name: "Monadscan",
      url: "https://monadscan.com/",
    },
  },
  contracts: {
    ...viemMonad.contracts,
    multicall3: {
      address: "0xcA11bde05977b3631167028862bE2a173976CA11",
      blockCreated: 9248132,
    },
  },
});

const hemiWithMulticall3 = defineChain({
  ...hemi,
  contracts: {
    ...hemi.contracts,
    multicall3: {
      address: "0xcA11bde05977b3631167028862bE2a173976CA11",
    },
  },
});

const plasmaWithMulticall3 = defineChain({
  ...plasma,
  contracts: {
    ...plasma.contracts,
    multicall3: {
      address: "0xcA11bde05977b3631167028862bE2a173976CA11",
    },
  },
});

const somnia = defineChain({
  id: 5031,
  name: "Somnia",
  blockTime: 200,
  nativeCurrency: {
    name: "Somnia",
    symbol: "STT",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://api.infra.mainnet.somnia.network"],
    },
  },
  blockExplorers: {
    default: {
      name: "Somnia Explorer",
      url: "https://explorer.somnia.network",
    },
  },
  contracts: {
    multicall3: {
      address: "0x5e44F178E8cF9B2F5409B6f18ce936aB817C5a11",
      blockCreated: 38516341,
    },
  },
  testnet: false,
});

const megaETH = defineChain({
  ...sdkChains.MegaETH,
  blockExplorers: {
    default: {
      name: "MegaETH Explorer",
      url: "https://megaeth.blockscout.com/",
    },
  },
});

export const chains = [
  mainnet,
  optimism,
  arbitrum,
  base,
  avalanche,
  bsc,
  worldchain,
  etherlink,
  hemiWithMulticall3,
  berachain,
  plasmaWithMulticall3,
  monad,
  somnia,
  megaETH,
] as const;

export const ADDRESS_PROVIDER = process.env.NEXT_PUBLIC_ADDRESS_PROVIDER;

export function drpcUrl(chainName: string) {
  const apiKey = process.env.NEXT_PUBLIC_DRPC_API_KEY;
  if (!apiKey) {
    throw new Error("NEXT_PUBLIC_DRPC_API_KEY is not set");
  }
  return `https://lb.drpc.org/${chainName}/${apiKey}`;
}

const getHyperRpcUrl = (chainId: number) => {
  return `https://${chainId}.rpc.hypersync.xyz`;
};

/**
 * The http transport ArchiveTransport builds from `primaryRpcUrl`, with every
 * request also copied to the rpc-proxy when shadowing is on
 */
const shadowedPrimaryTransport = (chain: Chain, url: string): Transport =>
  http(url, {
    retryCount: 3,
    retryDelay: 150,
    timeout: 10000,
    fetchFn: shadowFetchFn(chain.id),
  });

export const getChainTransport = (chain: Chain): Transport => {
  // User-defined RPC (set via header settings) takes precedence and becomes the default.
  const customRpcUrl = getCustomRpcUrl(chain.id);

  if (chain.id === mainnet.id) {
    if (customRpcUrl) {
      return new ArchiveTransport({
        primaryTransport: shadowedPrimaryTransport(chain, customRpcUrl),
        archiveRpcUrl: "https://api.gear-dev.dev/rpc/1",
        blockThreshold: 49,
        enableLogging: true,
      }).getTransport();
    }

    return http(drpcUrl("ethereum") || process.env.NEXT_PUBLIC_RPC_URL, {
      retryCount: 3,
      retryDelay: 1000,
      timeout: 10000,
      fetchFn: shadowFetchFn(chain.id),
    });
  }

  if (chain.id === monad.id) {
    const primaryTransport = chunkedLogsTransport({
      transport: http(customRpcUrl ?? monad.rpcUrls.default.http[0], {
        batch: true,
        fetchFn: shadowFetchFn(chain.id),
      }),
      chunkSize: 100,
      enableLogging: true,
    });

    return new ArchiveTransport({
      primaryTransport,
      archiveRpcUrl:
        "https://permissionless-staging.gearbox.foundation/api/thirdweb/rpc/143",
      blockThreshold: 199,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === somnia.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? chain.rpcUrls.default.http[0],
      archiveRpcUrl:
        "https://permissionless-staging.gearbox.foundation/api/thirdweb/rpc/5031",
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === etherlink.id) {
    return new ArchiveTransport({
      primaryTransport: shadowedPrimaryTransport(
        chain,
        customRpcUrl ?? "https://node.mainnet.etherlink.com",
      ),
      archiveRpcUrl: "https://api.gear-dev.dev/rpc/42793",
      blockThreshold: 499,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === bsc.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("bsc"),
      archiveRpcUrl: "https://bsc.rpc.hypersync.xyz",
      blockThreshold: 50,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === hemi.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("hemi"),
      archiveRpcUrl: "https://explorer.hemi.xyz/api/eth-rpc",
      blockThreshold: 50,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === berachain.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("berachain"), // "https://rpc.berachain-apis.com",
      archiveRpcUrl: getHyperRpcUrl(chain.id),
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === plasma.id) {
    return new ArchiveTransport({
      primaryTransport: shadowedPrimaryTransport(
        chain,
        customRpcUrl ?? drpcUrl("plasma"),
      ),
      archiveRpcUrl:
        "https://plasma.gateway.tenderly.co/75ewmNAMLVnWRFd6qJ54PG",
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === optimism.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("optimism"),
      archiveRpcUrl: "https://explorer.optimism.io/api/eth-rpc",
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === arbitrum.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("arbitrum"),
      archiveRpcUrl: "https://arbitrum.blockscout.com/api/eth-rpc",
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  if (chain.id === megaETH.id) {
    return new ArchiveTransport({
      primaryRpcUrl: customRpcUrl ?? drpcUrl("megaeth"),
      archiveRpcUrl: "https://megaeth.blockscout.com/api/eth-rpc",
      blockThreshold: 999,
      enableLogging: true,
    }).getTransport();
  }

  // Try to use window.ethereum if available
  // if (typeof window !== "undefined" && window.ethereum) {
  //   return custom(window.ethereum);
  // }

  // Prefer chain-specific default RPC if available to avoid cross-network leakage
  return http(customRpcUrl ?? chain.rpcUrls.default.http[0], {
    retryCount: 3,
    retryDelay: 1000,
    timeout: 10000,
  });
};

export const config = createConfig(
  getDefaultConfig({
    chains,
    transports: {
      [mainnet.id]: getChainTransport(mainnet),
      [base.id]: getChainTransport(base),
      [avalanche.id]: getChainTransport(avalanche),
      // [monadTestnet.id]: getChainTransport(monadTestnet),
      [bsc.id]: getChainTransport(bsc),
      [worldchain.id]: getChainTransport(worldchain),
      [etherlink.id]: getChainTransport(etherlink),
      [hemi.id]: getChainTransport(hemi),
      [berachain.id]: getChainTransport(berachain),
      [plasma.id]: getChainTransport(plasma),
      [optimism.id]: getChainTransport(optimism),
      [arbitrum.id]: getChainTransport(arbitrum),
      [monad.id]: getChainTransport(monad),
      [somnia.id]: getChainTransport(somnia),
      [megaETH.id]: getChainTransport(megaETH),
    } as Record<number, Transport>,

    // connectors: [
    //   safe({
    //     allowedDomains: [/app.safe.global$/],
    //   }),
    //   walletConnect({
    //     projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "",
    //     qrModalOptions: { themeVariables: { "--wcm-z-index": "210" } },
    //   }),
    //   injected(),
    // ],

    walletConnectProjectId:
      process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "",

    // Required App Info
    appName: "Gearbox Safe",

    // Optional App Info
    appDescription: "Gearbox Safe",
    appUrl: "https://gearbox.fi", // your app's url
    appIcon: "https://static.gearbox.fi/logo/logo_symbol.png", // your app's icon, no bigger than 1024x1024px (max. 1MB)
  }),
);

export const defaultChainId = 1;

export const SDK_GAS_LIMIT_BY_CHAIN: Record<number, bigint> = {
  [monad.id]: 100_000_000n,
}; // SDK set by default gas limit to 550_000_000n
