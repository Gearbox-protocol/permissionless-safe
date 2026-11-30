import { RawTx } from "@gearbox-protocol/sdk/onchain";
import {
  Account,
  Address,
  Chain,
  parseEther,
  PublicClient,
  TestClient,
  Transport,
  WalletClient,
} from "viem";

export type ForkClient = PublicClient<Transport, Chain> & TestClient<"anvil">;

/**
 * Sends transaction on anvil fork from any address and throws if it reverts.
 * Code of the sender is removed, so that contracts (e.g. Safes and timelocks) can send transactions too
 */
export async function impersonateAndSendTx({
  client,
  walletClient,
  from,
  tx,
}: {
  client: ForkClient;
  walletClient: WalletClient<Transport, Chain>;
  from: Address | Account;
  tx: Pick<RawTx, "to" | "callData"> &
    Partial<Pick<RawTx, "value" | "description">>;
}) {
  const address = typeof from === "string" ? from : from.address;
  await client.setBalance({ address, value: parseEther("10") });
  if (typeof from === "string") {
    await client.setCode({ address, bytecode: "0x" });
    await client.impersonateAccount({ address });
  }

  const hash = await walletClient.sendTransaction({
    account: from,
    chain: walletClient.chain,
    to: tx.to,
    data: tx.callData,
    value: BigInt(tx.value || 0),
    gas: 29_000_000n,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") {
    throw new Error(
      `tx ${hash} from ${address} to ${tx.to} reverted${tx.description ? `: ${tx.description}` : ""}`
    );
  }
  return receipt;
}
