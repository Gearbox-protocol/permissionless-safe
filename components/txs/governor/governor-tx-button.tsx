"use client";

import { chains } from "@/config/wagmi";
import { ParsedSignedTx } from "@/core/safe-tx";
import {
  useIsSafeApp,
  useSafeParams,
  useSendGovernorTx,
  useSignTx,
} from "@/hooks";
import { formatTimeRemaining } from "@/utils/format";
import { TimelockTxStatus } from "@/utils/tx-status";
import { Button } from "@gearbox-protocol/ui-kit";
import { useSafeAppsSDK } from "@safe-global/safe-apps-react-sdk";
import { ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { Address, Hex, zeroAddress } from "viem";
import { useAccount } from "wagmi";
import { TransactionInfoDialog } from "../transaction-info-dialog";

interface ButtonTxProps {
  cid: string;
  chainId: number;
  tx: ParsedSignedTx;
  safeAddress: Address;
  governor: Address;
}

const getButtonText = (status: TimelockTxStatus, eta: number = 0) => {
  switch (status) {
    case TimelockTxStatus.Queued: {
      return `ETA is in ${formatTimeRemaining(eta)}`;
    }
    case TimelockTxStatus.Executed: {
      return "Executed";
    }
    case TimelockTxStatus.Canceled: {
      return "Canceled";
    }
    case TimelockTxStatus.Expired:
    case TimelockTxStatus.Stale: {
      return "Skipped";
    }
    case TimelockTxStatus.NotFound: {
      return "Queue";
    }
    case TimelockTxStatus.Ready: {
      return "Execute";
    }
  }
};

function ExplorerTxLink({
  chainId,
  txHash,
}: {
  chainId: number;
  txHash?: Hex;
}) {
  const explorer = chains.find(({ id }) => id === chainId)?.blockExplorers
    ?.default?.url;
  if (!txHash || !explorer) return null;

  return (
    <div className="mx-[-12px]" onClick={(e) => e.stopPropagation()}>
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => {
          e.stopPropagation();
          window.open(
            `${explorer}${explorer.endsWith("/") ? "" : "/"}tx/${txHash}`,
            "_blank"
          );
        }}
      >
        <ExternalLink className="h-4 w-4" />
      </Button>
    </div>
  );
}

export function GovernorButtonTx({
  cid,
  chainId,
  tx,
  safeAddress,
  governor,
}: ButtonTxProps) {
  const [isSent, setIsSent] = useState(false);
  const [alreadySigned, setAlreadySigned] = useState(false);

  const { signers, threshold, nonce } = useSafeParams(chainId, safeAddress);
  const { address } = useAccount();

  const { sdk } = useSafeAppsSDK();
  const isSafeApp = useIsSafeApp(safeAddress);

  const { send: sendTx, isPending: isSendPending } = useSendGovernorTx(
    chainId,
    safeAddress,
    governor,
    tx
  );
  const { sign: signTx, isPending: isSignPending } = useSignTx({
    chainId,
    cid,
    safeAddress,
    onSuccess: (txHash) => {
      if (txHash.toLowerCase() === tx.hash.toLowerCase()) {
        setAlreadySigned(true);
      }
    },
  });

  const canSign = useMemo(() => {
    return (
      !alreadySigned &&
      // TODO: check tx was not added
      (isSafeApp ||
        ((signers || [])
          .map((addr) => addr.toLowerCase())
          .some((s) => s === address?.toLowerCase()) &&
          !tx.signedBy
            .map((s) => s.toLowerCase())
            .includes(address?.toLowerCase() || zeroAddress)))
    );
  }, [signers, address, tx.signedBy, alreadySigned, isSafeApp]);

  const [canSignaAndSend, canSend] = useMemo(() => {
    return [
      canSign && tx.signedBy.length + 1 >= Number(threshold || 0n),
      tx.signedBy.length >= Number(threshold || 0n),
    ];
  }, [canSign, threshold, tx.signedBy]);

  const isNonceReady = useMemo(() => {
    return tx.nonce === (nonce || 0n);
  }, [nonce, tx.nonce]);

  const isSignButton = useMemo(() => {
    return isSafeApp || (!isSendPending && !canSend);
  }, [isSafeApp, isSendPending, canSend]);

  const isSendButton = useMemo(() => {
    return !isSafeApp && (canSend || (!isSignPending && canSignaAndSend));
  }, [isSafeApp, canSend, isSignPending, canSignaAndSend]);

  if (
    [
      TimelockTxStatus.Expired,
      TimelockTxStatus.Stale,
      TimelockTxStatus.Queued,
      TimelockTxStatus.Canceled,
      TimelockTxStatus.Executed,
    ].includes(tx.status)
  ) {
    return (
      <>
        <span className="flex items-center text-foreground gap-1">
          <span className="text-2xl">•</span>
          <span className="text-foreground">{getButtonText(tx.status, tx.eta)}</span>
        </span>
        <ExplorerTxLink chainId={chainId} txHash={tx.statusTxHash} />
      </>
    );
  }

  return (
    <>
      <ExplorerTxLink chainId={chainId} txHash={tx.statusTxHash} />
      {isSignButton && (
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={async (e) => {
              if (!isSignPending) {
                e.stopPropagation();
                if (isSafeApp) {
                  await sdk.txs.send({
                    txs: tx.calls.map((tx) => ({
                      ...tx,
                      value: tx.value.toString(),
                    })),
                  });
                } else {
                  await signTx({ txHash: tx.hash });
                }
              }
            }}
            disabled={!canSign}
            className={`px-6 bg-transparent border border-success text-success hover:bg-success/10 ${
              !canSign && "border-gray-60 text-gray-60 hover:bg-transparent"
            }`}
          >
            {isSignPending ? "Signing..." : "Confirm"}
          </Button>
          <TransactionInfoDialog isConfirmButton={true} />
        </div>
      )}

      {isSendButton && (
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={async (e) => {
              if (!isSendPending) {
                e.stopPropagation();
                const isTxSent = await sendTx();
                setIsSent(!!isTxSent);
              }
            }}
            disabled={!isNonceReady || isSent}
            className="px-6 bg-transparent border border-success text-success hover:bg-success/10 min-w-[100px]"
          >
            {isSent
              ? TimelockTxStatus.NotFound
                ? "Queued"
                : "Executed"
              : isNonceReady
                ? isSendPending
                  ? TimelockTxStatus.NotFound
                    ? "Queueing.."
                    : "Executing.."
                  : getButtonText(tx.status, tx.eta)
                : "Ready"}
          </Button>
          <TransactionInfoDialog isConfirmButton={false} canSend={canSend} />
        </div>
      )}
    </>
  );
}
