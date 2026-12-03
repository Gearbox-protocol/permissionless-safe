import { safeAbi } from "@/abi";
import { BaseContract } from "@gearbox-protocol/sdk/onchain";
import {
  getBlockNumberByTimestamp,
  TimeLockContract,
} from "@gearbox-protocol/sdk/permissionless";
import {
  Address,
  Chain,
  decodeAbiParameters,
  Hash,
  Hex,
  PublicClient,
  Transport,
} from "viem";
import { HOUR_24 } from "./constant";

export enum TimelockTxStatus {
  NotFound,
  Expired, // @note too late for queueing
  Queued,
  Ready,
  Canceled,
  Stale, // @note too late for executing
  Executed,
}

export async function getTxStatus(args: {
  publicClient: PublicClient<Transport, Chain>;
  timelock: Address;
  txHash: Hash;
  eta: number;
  createdAtBlock?: number;
}): Promise<{
  status: TimelockTxStatus;
  blockNumber: number;
  /**
   * Transaction that emitted the event status is derived from:
   * execution for executed, cancellation for canceled, queueing for queued, ready and stale
   */
  statusTxHash?: Hash;
}> {
  const { publicClient, timelock, txHash, eta, createdAtBlock = 0 } = args;

  const lastBlockTimestamp = await publicClient
    .getBlock()
    .then((block) => Number(block.timestamp));

  const timeLockContract = new TimeLockContract(timelock, publicClient);

  const [etaBlock, staleBlock] = await Promise.all([
    getBlockNumberByTimestamp(publicClient, eta),
    getBlockNumberByTimestamp(publicClient, eta + 14 * HOUR_24),
  ]);

  // const events = [
  //   "ExecuteTransaction",
  //   "CancelTransaction",
  //   "QueueTransaction",
  // ].map(
  //   (eventName) =>
  //     encodeEventTopics({
  //       abi: timelockAbi,
  //       eventName: eventName as
  //         | "CancelTransaction"
  //         | "ExecuteTransaction"
  //         | "QueueTransaction",
  //       args: {},
  //     })[0]
  // );

  // const logs = await publicClient.getLogs({
  //   address: timelock,
  //   fromBlock: BigInt(createdAtBlock),
  //   toBlock: BigInt(toBlock),
  //   topics: [events, [txHash]],
  // } as {
  //   address: `0x${string}`;
  //   fromBlock: bigint;
  //   toBlock: BlockTag | bigint;
  //   topics: (string[] | string | null)[];
  // });

  // const parsedLogs = parseEventLogs({
  //   abi: timelockAbi,
  //   logs,
  // }).filter(
  //   (log) =>
  //     (log.eventName === "ExecuteTransaction" ||
  //       log.eventName === "CancelTransaction" ||
  //       log.eventName === "QueueTransaction") &&
  //     (log.args?.txHash ?? "").toLowerCase() === txHash.toLowerCase()
  // );

  const parsedLogs = (
    await Promise.all([
      timeLockContract.getEvents(
        "ExecuteTransaction",
        BigInt(createdAtBlock),
        BigInt(staleBlock),
        { txHash }
      ),
      timeLockContract.getEvents(
        "CancelTransaction",
        BigInt(createdAtBlock),
        BigInt(staleBlock),
        { txHash }
      ),
      timeLockContract.getEvents(
        "QueueTransaction",
        BigInt(createdAtBlock),
        BigInt(etaBlock),
        { txHash }
      ),
    ])
  ).flat();

  let status = TimelockTxStatus.NotFound;
  let blockNumber = -1;
  let queueTxHash: Hash | undefined;
  let finalTxHash: Hash | undefined;

  for (const log of parsedLogs) {
    switch (log.eventName) {
      case "ExecuteTransaction": {
        blockNumber = Number(log.blockNumber);
        status = TimelockTxStatus.Executed;
        finalTxHash = log.transactionHash;
        break;
      }
      case "CancelTransaction": {
        blockNumber = Number(log.blockNumber);
        status = TimelockTxStatus.Canceled;
        finalTxHash = log.transactionHash;
        break;
      }
      case "QueueTransaction": {
        blockNumber = Number(log.blockNumber);
        queueTxHash = log.transactionHash;
        if (status === TimelockTxStatus.NotFound) {
          status = TimelockTxStatus.Queued;
        }
        break;
      }
    }
  }

  if (status === TimelockTxStatus.Queued) {
    if (eta <= lastBlockTimestamp) {
      status = TimelockTxStatus.Ready;
    }

    if (lastBlockTimestamp > eta + 14 * HOUR_24) {
      return {
        blockNumber: -1,
        status: TimelockTxStatus.Stale,
        statusTxHash: queueTxHash,
      };
    }
  } 
  
  if (status === TimelockTxStatus.NotFound && lastBlockTimestamp + HOUR_24 > eta) {
    return {
      blockNumber: -1,
      status: TimelockTxStatus.Expired,
    };
  }

  return {
    blockNumber,
    status,
    statusTxHash:
      status === TimelockTxStatus.Executed ||
      status === TimelockTxStatus.Canceled
        ? finalTxHash
        : queueTxHash,
  };
}

export async function executedSafeTxs(args: {
  publicClient: PublicClient<Transport, Chain>;
  safe: Address;
  createdAtBlock?: number;
}): Promise<
  {
    txHash: Hex;
    safeTxHash: Hex;
  }[]
> {
  const { publicClient, safe, createdAtBlock = 0 } = args;

  const safeContract = new BaseContract(
    { client: publicClient },
    { addr: safe, abi: safeAbi, name: "Safe" }
  );
  const block = await publicClient.getBlock();

  const parsedLogs = await safeContract.getEvents(
    "ExecutionSuccess",
    // @note if createdAt was not specified 1000000 blocks probably would be enough
    BigInt(!!createdAtBlock ? createdAtBlock : block.number - 1000000n),
    block.number
  );

  return parsedLogs.map((log) => {
    if (!!log.args.txHash) {
      return {
        txHash: log.transactionHash,
        safeTxHash: log.args.txHash!,
      };
    }

    try {
      const decoded = decodeAbiParameters(
        [
          { name: "txHash", type: "bytes32" },
          { name: "payment", type: "uint256" },
        ],
        log.data
      );

      return {
        txHash: log.transactionHash,
        safeTxHash: decoded[0],
      };
    } catch (error) {
      console.error(error);
      throw new Error(
        `Failed to decode Execution event from safe in tx ${log.transactionHash}`
      );
    }
  });
}
