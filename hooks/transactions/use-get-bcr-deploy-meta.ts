import { iBytecodeRepositoryAbi } from "@gearbox-protocol/sdk/abi/310/iBytecodeRepository";
import { json_stringify } from "@gearbox-protocol/sdk/onchain";
import {
  Addresses,
  BytecodeRepositoryContract,
} from "@gearbox-protocol/sdk/permissionless";
import { useQuery } from "@tanstack/react-query";
import {
  Address,
  BaseError,
  Chain,
  decodeFunctionData,
  Hex,
  hexToString,
  isAddressEqual,
  PublicClient,
  Transport,
} from "viem";
import { usePublicClient } from "wagmi";

export interface BcrDeployCall {
  bytecodeRepository: Address;
  contractType: string;
  version: bigint;
  constructorParams: Hex;
  salt: Hex;
}

export interface BcrDeployMeta {
  expectedAddress?: Address;
  isDeployed?: boolean;
  error?: string;
}

export function decodeBcrDeployCall(
  target: Address,
  data: Hex
): BcrDeployCall | undefined {
  if (!isAddressEqual(target, Addresses.BYTECODE_REPOSITORY)) return undefined;

  try {
    const decoded = decodeFunctionData({ abi: iBytecodeRepositoryAbi, data });
    if (decoded.functionName !== "deploy") return undefined;

    const [contractType, version, constructorParams, salt] = decoded.args;
    return {
      bytecodeRepository: target,
      contractType: hexToString(contractType, { size: 32 }),
      version,
      constructorParams,
      salt,
    };
  } catch {
    return undefined;
  }
}

export function formatBcrDeployMeta(meta: BcrDeployMeta): string {
  if (meta.error) return `failed to compute: ${meta.error}`;
  return `${meta.expectedAddress} [${meta.isDeployed ? "already deployed" : "not deployed yet"}]`;
}

/**
 * Computes addresses of bytecode repository deployments
 * @param deployer - caller of `deploy` on the bytecode repository, it is mixed into the salt
 * @param deploys - deployments, result has the same order, undefined items are skipped
 */
export function useGetBcrDeployMeta(
  chainId: number,
  deployer: Address | undefined,
  deploys: (BcrDeployCall | undefined)[]
) {
  const publicClient = usePublicClient({ chainId });
  const hasDeploys = deploys.some((deploy) => !!deploy);

  const { data, isLoading, error } = useQuery({
    queryKey: ["bcrDeployMeta", chainId, deployer, json_stringify(deploys)],
    queryFn: async () => {
      if (!publicClient || !deployer) return null;

      return await Promise.all(
        deploys.map(async (deploy): Promise<BcrDeployMeta | undefined> => {
          if (!deploy) return undefined;

          const bcr = new BytecodeRepositoryContract(
            deploy.bytecodeRepository,
            publicClient as PublicClient<Transport, Chain>
          );

          try {
            const expectedAddress = await bcr.computeAddress({
              contractType: deploy.contractType,
              version: Number(deploy.version),
              encodedParams: deploy.constructorParams,
              salt: deploy.salt,
              owner: deployer,
            });
            const code = await publicClient.getCode({
              address: expectedAddress,
            });

            return {
              expectedAddress,
              isDeployed: !!code && code !== "0x",
            };
          } catch (e) {
            return {
              error: e instanceof BaseError ? e.shortMessage : String(e),
            };
          }
        })
      );
    },
    enabled: !!publicClient && !!deployer && hasDeploys,
    retry: 3,
  });

  return {
    deploys: data ?? undefined,
    isLoading: hasDeploys && isLoading,
    error,
  };
}
