import { getPriceFeedInfo } from "@/utils/price-feed-info";
import { OnchainSDK } from "@gearbox-protocol/sdk/onchain";
import { useQueries } from "@tanstack/react-query";
import { Address } from "viem";
import { usePublicClient } from "wagmi";

export function useGetPriceFeedsInfo({
  sdk,
  priceFeeds,
}: {
  sdk: OnchainSDK;
  priceFeeds: Address[];
}) {
  const publicClient = usePublicClient({ chainId: sdk.chainId });

  return useQueries({
    queries: priceFeeds.map((priceFeed) => ({
      queryKey: ["price-feed-info", sdk.chainId, priceFeed],
      queryFn: async () => {
        if (!publicClient) return;

        return await getPriceFeedInfo(publicClient, sdk, priceFeed);
      },
      enabled: !!publicClient,
      retry: 3,
    })),
  });
}
