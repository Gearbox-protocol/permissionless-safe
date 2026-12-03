import { RenderAddressText } from "@/components/ui/render-address-text";
import { BcrDeployMeta, formatBcrDeployMeta } from "@/hooks";
import { Skeleton } from "@gearbox-protocol/ui-kit";
import { BaseError } from "viem";
import { useAccount } from "wagmi";

interface BcrDeployAddressRowProps {
  meta?: BcrDeployMeta;
  isLoading: boolean;
  error?: Error | null;
}

export function BcrDeployAddressRow({
  meta,
  isLoading,
  error,
}: BcrDeployAddressRowProps) {
  const { chain } = useAccount();

  if (!isLoading && !meta && !error) return null;

  const text = meta
    ? formatBcrDeployMeta(meta)
    : formatBcrDeployMeta({
        error: error instanceof BaseError ? error.shortMessage : String(error),
      });

  return (
    <div className="grid grid-cols-[140px_auto] gap-2 items-center">
      <div className="h-full flex items-top text-muted-foreground">
        expected Address:{" "}
      </div>
      {isLoading ? (
        <Skeleton className="h-4 w-1/2" />
      ) : (
        <div className="text-medium text-sm font-mono break-all">
          <RenderAddressText
            text={text}
            blockExplorerUrl={chain?.blockExplorers?.default?.url}
          />
        </div>
      )}
    </div>
  );
}
