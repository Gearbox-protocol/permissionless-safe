"use client";

import HeaderLayout from "@/components/header";
import { Layout, ThemeProvider } from "@gearbox-protocol/ui-kit";
import { GearboxFooter } from "@/components/ui-kit-compat";
import { Providers } from "./providers";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="dark">
      <Providers>
        <Layout
          header={<HeaderLayout />}
          footer={
            <GearboxFooter
              appName="Safe"
              legalAppName="Permissionless Safe"
              showLegalLinks
              showDeveloperLinks
              legalReferences={{
                termsOfService: "/legal/terms-of-service",
                privacyNotice: "/legal/privacy-notice",
                riskDisclosure: "/legal/risk-disclosure",
              }}
            />
          }
        >
          {children}
        </Layout>
      </Providers>
    </ThemeProvider>
  );
}
