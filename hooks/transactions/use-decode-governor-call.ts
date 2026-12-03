import { Call } from "@/core/safe-tx";
import { governorAbi } from "@gearbox-protocol/sdk/abi/governance/governor";
import { ParsedCall } from "@gearbox-protocol/sdk/onchain";
import { GovernorContract } from "@gearbox-protocol/sdk/permissionless";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  Address,
  Chain,
  concat,
  decodeFunctionData,
  isAddressEqual,
  PublicClient,
  toFunctionSelector,
  Transport,
} from "viem";
import { usePublicClient } from "wagmi";
import {
  BcrDeployCall,
  decodeBcrDeployCall,
  useGetBcrDeployMeta,
} from "./use-get-bcr-deploy-meta";

export function useDecodeGovernorCall(
  chainId: number,
  governor: Address,
  call: Call
): ParsedCall {
  const publicClient = usePublicClient({ chainId });
  const governorContract = new GovernorContract(
    governor,
    publicClient as PublicClient<Transport, Chain>
  );

  if (call.to.toLowerCase() !== governor.toLowerCase()) {
    return {
      chainId,
      target: call.to,
      contractType: "",
      label: "Unknown contract",
      functionName: `Unknown function: ${call.data}`,
      args: {},
    };
  }
  return governorContract.parseFunctionData(call.data);
}

export function useDecodeGovernorCalls(
  chainId: number,
  governor: Address,
  calls: Call[]
): ParsedCall[] {
  const publicClient = usePublicClient({ chainId });
  const governorContract = new GovernorContract(
    governor,
    publicClient as PublicClient<Transport, Chain>
  );

  return calls.map((call) => {
    if (call.to.toLowerCase() !== governor.toLowerCase()) {
      return {
        chainId,
        target: call.to,
        contractType: "",
        label: "Unknown contract",
        functionName: `Unknown function: ${call.data}`,
        args: {},
      };
    }
    return governorContract.parseFunctionData(call.data);
  });
}

/**
 * Returns bytecode repository deployments of governor call, one per timelock transaction:
 * single one for `queueTransaction`, one per batch transaction for `executeBatch`
 */
function decodeGovernorBcrDeploys(
  governor: Address,
  call: Call
): (BcrDeployCall | undefined)[] {
  if (!isAddressEqual(call.to, governor)) return [];

  const decodeTimelockTx = (tx: {
    target: Address;
    signature: string;
    data: `0x${string}`;
  }) => {
    try {
      return decodeBcrDeployCall(
        tx.target,
        concat([toFunctionSelector(tx.signature), tx.data])
      );
    } catch {
      return undefined;
    }
  };

  try {
    const decoded = decodeFunctionData({ abi: governorAbi, data: call.data });

    switch (decoded.functionName) {
      case "queueTransaction": {
        const [target, , signature, data] = decoded.args;
        return [decodeTimelockTx({ target, signature, data })];
      }
      case "executeBatch": {
        const [txs] = decoded.args;
        return txs.map(decodeTimelockTx);
      }
      default:
        return [];
    }
  } catch {
    return [];
  }
}

export function useGetGovernorCallMeta(
  chainId: number,
  governor: Address,
  call: Call
) {
  const publicClient = usePublicClient({ chainId });

  const bcrDeploys = useMemo(
    () => decodeGovernorBcrDeploys(governor, call),
    [governor, call]
  );
  const hasBcrDeploys = bcrDeploys.some((deploy) => !!deploy);

  // timelock executes queued transactions, so it is the deployer
  const {
    data: timeLock,
    isLoading: isLoadingTimeLock,
    error: errorTimeLock,
  } = useQuery({
    queryKey: ["governorTimeLock", chainId, governor],
    queryFn: async () => {
      if (!publicClient) return null;

      return await publicClient.readContract({
        address: governor,
        abi: governorAbi,
        functionName: "timeLock",
      });
    },
    enabled: !!publicClient && hasBcrDeploys,
    retry: 3,
  });

  const bcrDeployMeta = useGetBcrDeployMeta(
    chainId,
    timeLock ?? undefined,
    bcrDeploys
  );

  return {
    bcrDeployCalls: bcrDeploys,
    bcrDeploys: bcrDeployMeta.deploys,
    isLoadingBcrDeploys:
      hasBcrDeploys && (isLoadingTimeLock || bcrDeployMeta.isLoading),
    errorBcrDeploys: errorTimeLock || bcrDeployMeta.error,
  };
}
