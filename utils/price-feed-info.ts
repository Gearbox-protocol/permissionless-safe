import { iVersionAbi } from "@gearbox-protocol/sdk/abi/iVersion";
import {
  OnchainSDK,
  simulateWithPriceUpdates,
} from "@gearbox-protocol/sdk/onchain";
import { Address, hexToString, PublicClient } from "viem";

/**
 * Returns price feed's `latestRoundData` simulated with price updates and its type
 * (contract type postfix, `EXTERNAL` for feeds without one)
 */
export async function getPriceFeedInfo(
  publicClient: PublicClient,
  sdk: OnchainSDK,
  priceFeed: Address
) {
  const updateTxs = await sdk.priceFeeds.generateExternalPriceFeedsUpdateTxs([
    priceFeed,
  ]);

  const price = await simulateWithPriceUpdates(publicClient, {
    priceUpdates: updateTxs.txs,
    contracts: [
      {
        address: priceFeed,
        abi: [
          {
            inputs: [],
            name: "latestRoundData",
            outputs: [
              { name: "roundId", type: "uint80" },
              { name: "answer", type: "int256" },
              { name: "startedAt", type: "uint256" },
              { name: "updatedAt", type: "uint256" },
              { name: "answeredInRound", type: "uint80" },
            ],
            stateMutability: "view",
            type: "function",
          },
        ],
        functionName: "latestRoundData",
        args: [],
      },
    ],
    gas: sdk.gasLimit,
  });

  try {
    const type = await publicClient.readContract({
      address: priceFeed,
      abi: iVersionAbi,
      functionName: "contractType",
    });

    const splittedType = hexToString(type, { size: 32 }).split("::");

    return { price, type: splittedType[splittedType.length - 1] };
  } catch {
    return { price, type: "EXTERNAL" };
  }
}
