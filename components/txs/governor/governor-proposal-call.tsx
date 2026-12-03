import { BcrDeployAddressRow } from "./bcr-deploy-address-row";
import { RenderAddressText } from "@/components/ui/render-address-text";
import { Call } from "@/core/safe-tx";
import {
  formatBcrDeployMeta,
  useDecodeGovernorCall,
  useGetGovernorCallMeta,
} from "@/hooks";
import { ExpandablCall } from "@/components/ui-kit-compat";
import { json_stringify } from "@gearbox-protocol/sdk/onchain";
import { deepJsonParse } from "@gearbox-protocol/sdk/permissionless";
import { useCallback, useMemo } from "react";
import { Address, BaseError } from "viem";
import { useAccount } from "wagmi";

interface ProposalCallProps {
  chainId: number;
  governor: Address;
  index: number;
  call: Call;
}

export function GovernorProposalCall({
  chainId,
  governor,
  index,
  call,
}: ProposalCallProps) {
  const { chain } = useAccount();
  const parsedCall = useDecodeGovernorCall(chainId, governor, call);
  const { bcrDeployCalls, bcrDeploys, isLoadingBcrDeploys, errorBcrDeploys } =
    useGetGovernorCallMeta(chainId, governor, call);
  const isBatch = "txs" in parsedCall.args;

  // batch deployments are shown inside their transactions, in the same order
  const args = useMemo(() => {
    if (!isBatch || !bcrDeployCalls.some(Boolean)) return parsedCall.args;

    try {
      const txs = deepJsonParse(parsedCall.args.txs);
      if (!Array.isArray(txs)) return parsedCall.args;

      const getExpectedAddress = (i: number) => {
        const meta = bcrDeploys?.[i];
        if (meta) return formatBcrDeployMeta(meta);
        if (isLoadingBcrDeploys) return "loading...";
        return formatBcrDeployMeta({
          error:
            errorBcrDeploys instanceof BaseError
              ? errorBcrDeploys.shortMessage
              : String(errorBcrDeploys),
        });
      };

      return {
        ...parsedCall.args,
        txs: json_stringify(
          txs.map((tx, i) =>
            bcrDeployCalls[i]
              ? { ...tx, expectedAddress: getExpectedAddress(i) }
              : tx
          )
        ),
      };
    } catch {
      return parsedCall.args;
    }
  }, [
    isBatch,
    parsedCall.args,
    bcrDeployCalls,
    bcrDeploys,
    isLoadingBcrDeploys,
    errorBcrDeploys,
  ]);

  const tryPrettyPrint = useCallback(
    (value: unknown) => {
      const parsed = deepJsonParse(value);

      if (typeof parsed === "object" && parsed !== null) {
        return (
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
            <RenderAddressText
              text={json_stringify(parsed)}
              blockExplorerUrl={chain?.blockExplorers?.default?.url}
            />
          </pre>
        );
      }

      return (
        <RenderAddressText
          text={String(parsed)}
          blockExplorerUrl={chain?.blockExplorers?.default?.url}
        />
      );
    },
    [chain]
  );

  const isDecoded = !parsedCall.functionName.startsWith("Unknown function");
  const isExpandable = !isDecoded || Object.keys(parsedCall.args).length > 0;
  const functionNamePostfix = parsedCall.args.signature
    ? parsedCall.args.signature.split("(")[0]
    : null;

  return (
    <ExpandablCall
      index={index}
      isExpandable={isExpandable}
      header={
        <>
          <span className="text-muted-foreground">
            {isDecoded
              ? `${parsedCall.functionName}${functionNamePostfix ? ":" : ""}`
              : "Unknown function"}
          </span>
          {isDecoded && functionNamePostfix && (
            <span>{functionNamePostfix}</span>
          )}
        </>
      }
    >
      {isDecoded ? (
        <>
          {Object.entries(args).map(([arg, value], i) => (
            <div
              key={i}
              className="grid grid-cols-[140px_auto] gap-2 items-center"
            >
              <div className="h-full flex items-top text-muted-foreground">
                {arg}:{" "}
              </div>
              <div className="text-medium text-sm font-mono break-all">
                {tryPrettyPrint(value)}
              </div>
            </div>
          ))}
          {!isBatch && (
            <BcrDeployAddressRow
              meta={bcrDeploys?.[0]}
              isLoading={isLoadingBcrDeploys}
              error={errorBcrDeploys}
            />
          )}
        </>
      ) : (
        <div className="grid grid-cols-[140px_auto] gap-2 items-center">
          <div className="h-full flex items-top text-muted-foreground">
            calldata:
          </div>
          <div className="text-medium text-sm font-mono break-all">
            {call.data}
          </div>
        </div>
      )}
    </ExpandablCall>
  );
}
