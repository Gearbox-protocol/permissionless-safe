"use client";

import { chains } from "@/config/wagmi";
import { useGetMarketConfiguratorInfo, useSDK } from "@/hooks";
import { safeSymbol } from "@/utils/format";
import {
  Card,
  CardTitle,
  CopyButton,
  ExternalButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TokenIcon,
} from "@gearbox-protocol/ui-kit";
import { PageLayout } from "@/components/ui-kit-compat";
import { shortenHash } from "@gearbox-protocol/sdk/permissionless";
import { CirclePause } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Address, formatUnits } from "viem";
import { AssetsTab } from "./tabs/tab-assets";
import { CreditManagerDetails } from "./tabs/tab-credit-manager-details";
import { LossPolicyTab } from "./tabs/tab-loss-policy";

export function MarketView({
  chainId,
  marketConfigurator,
  market,
  onClickBack,
}: {
  chainId: number;
  marketConfigurator: Address;
  market: Address;
  onClickBack: () => void;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("assets");

  const chain = chains.find(({ id }) => id === chainId);

  const { data: mcInfo } = useGetMarketConfiguratorInfo({
    chainId,
    address: marketConfigurator,
  });

  const { data: sdk } = useSDK({
    chainId,
    configurators: [marketConfigurator],
  });

  const marketSuite = useMemo(
    () =>
      (sdk?.marketRegister.markets ?? []).find(
        (m) => m.pool.pool.address.toLowerCase() === market.toLowerCase(),
      ),
    [sdk, market],
  );

  const sortedCreditManagers = useMemo(() => {
    if (!marketSuite || !sdk) return [];
    const underlyingDecimals = sdk.tokensMeta.decimals(
      marketSuite.pool.pool.underlying,
    );

    return marketSuite.creditManagers.sort((a, b) => {
      const limitA =
        marketSuite.pool.pool.creditManagerDebtParams.get(
          a.creditManager.address,
        )?.limit ?? 0n;

      const limitB =
        marketSuite.pool.pool.creditManagerDebtParams.get(
          b.creditManager.address,
        )?.limit ?? 0n;

      return (
        Number(formatUnits(limitB, underlyingDecimals)) -
        Number(formatUnits(limitA, underlyingDecimals))
      );
    });
  }, [sdk, marketSuite]);

  if (!marketSuite || !mcInfo || !sdk) return <></>;

  return (
    <PageLayout
      title={`${marketSuite.pool.pool.symbol} market`}
      icon={
        <TokenIcon
          symbol={safeSymbol(sdk.tokensMeta, marketSuite.pool.underlying)}
        />
      }
      description={
        <div className="flex items-center gap-2 text-foreground">
          <div className="text-sm text-muted-foreground break-all">
            {chain?.name ?? chainId} · {mcInfo.curatorName} ·{" "}
            {shortenHash(marketSuite.pool.pool.address)}
          </div>

          <div className="flex items-center">
            <CopyButton text={marketSuite.pool.pool.address} />
            {chain?.blockExplorers.default.url && (
              <ExternalButton
                url={`${chain.blockExplorers.default.url}/address/${marketSuite.pool.pool.address}`}
              />
            )}
          </div>
        </div>
      }
      backButton={{
        href: `/emergency?chainId=${chainId}&mc=${marketConfigurator}`,
        text: "Back to market configurator",
        onClick: (e?: React.MouseEvent) => {
          e?.preventDefault?.();
          router.push(`/emergency?chainId=${chainId}&mc=${marketConfigurator}`);
          onClickBack();
        },
      }}
    >
      <div className="space-y-6 overflow-y-auto">
        {marketSuite.pool.pool.isPaused && (
          <Card className="border-destructive p-6">
            <div className="flex items-center gap-2 items-start">
              <CirclePause className="h-7 w-7  text-destructive" />
              <div>
                <CardTitle className="text-destructive">
                  Pool is paused
                </CardTitle>
                <p className="text-sm text-muted-foreground/80">
                  This pool is temporarily paused
                </p>
              </div>
            </div>
          </Card>
        )}

        <div className="flex-1 overflow-x-hidden">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="h-full flex flex-col"
          >
            <TabsList className="flex w-full min-w-full overflow-x-auto">
              <div className="flex">
                <TabsTrigger value="assets">Assets</TabsTrigger>
                <TabsTrigger value="lossPolicy">Loss Policy</TabsTrigger>

                {sortedCreditManagers.map((cm) => (
                  <TabsTrigger
                    key={cm.creditManager.address}
                    value={`creditManagers-${cm.creditManager.address}`}
                  >
                    CM: {cm.name}
                  </TabsTrigger>
                ))}
              </div>
            </TabsList>

            <div className="flex gap-6 flex-1 pt-4">
              <div className="flex-grow overflow-y-auto">
                <TabsContent value="assets" className="mt-0">
                  <AssetsTab
                    sdk={sdk}
                    chainId={chainId}
                    marketConfigurator={marketConfigurator}
                    market={marketSuite}
                  />
                </TabsContent>

                <TabsContent value="lossPolicy" className="mt-0">
                  <LossPolicyTab
                    sdk={sdk}
                    chainId={chainId}
                    marketConfigurator={marketConfigurator}
                    market={marketSuite}
                  />
                </TabsContent>

                {sortedCreditManagers.map((cm) => (
                  <TabsContent
                    key={cm.creditManager.address}
                    value={`creditManagers-${cm.creditManager.address}`}
                    className="mt-0"
                  >
                    <CreditManagerDetails
                      sdk={sdk}
                      chainId={chainId}
                      marketConfigurator={marketConfigurator}
                      market={marketSuite}
                      creditSuite={cm}
                    />
                  </TabsContent>
                ))}
              </div>
            </div>
          </Tabs>
        </div>
      </div>
    </PageLayout>
  );
}
