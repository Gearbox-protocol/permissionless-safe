"use client";

import { LegalAgreementGuard } from "@/components/ui/legal-agreement-guard";
import { config } from "@/config/wagmi";
import { NextNavigationProvider } from "@/components/ui-kit-compat";
import { EnglishLocale } from "@gearbox-protocol/ui-kit";
import SafeProvider from "@safe-global/safe-apps-react-sdk";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConnectKitProvider } from "connectkit";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { IntlProvider } from "react-intl";
import { Toaster } from "sonner";
import { WagmiProvider } from "wagmi";
const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    // ui-kit components call `useIntl` whether or not they translate anything.
    <IntlProvider locale="en" messages={EnglishLocale}>
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          <ConnectKitProvider mode="dark">
            <SafeProvider>
              <NextNavigationProvider Link={NextLink} useRouter={useRouter} usePathname={usePathname}>
                <Toaster position="top-right" richColors theme="dark" closeButton />
                <LegalAgreementGuard>
                  {children}
                </LegalAgreementGuard>
              </NextNavigationProvider>
            </SafeProvider>
          </ConnectKitProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </IntlProvider>
  );
}

