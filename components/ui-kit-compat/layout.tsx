"use client";

import {
  AppBarNavItem,
  AppFooter,
  AppHeader,
  BackButton,
  BaseLink,
  Container,
  NavBarLogo,
  TabControl,
  cn,
} from "@gearbox-protocol/ui-kit";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";

const STATIC_SERVER = "https://static.gearbox.finance";

/* ------------------------------------------------------------------ header */

interface MobileMenuContextValue {
  closeMobileMenu: () => void;
}

const MobileMenuContext = createContext<MobileMenuContextValue>({
  closeMobileMenu: () => {},
});

export function useMobileMenu(): MobileMenuContextValue {
  return useContext(MobileMenuContext);
}

export interface HeaderProps extends HTMLAttributes<HTMLElement> {
  navigation?: ReactNode;
  logo?: ReactNode;
  actions?: ReactNode;
  fixed?: boolean;
  sticky?: boolean;
  containerClassName?: string;
  mobileMenuContent?: ReactNode;
  mobileMenuOpen?: boolean;
  onMobileMenuOpenChange?: (open: boolean) => void;
}

/**
 * ui-kit 4's AppHeader takes structured slots rather than children, so the v3
 * Header props are mapped onto them: navigation -> tabs, logo -> desktopLogo,
 * mobileMenuContent -> mobileMenu.
 */
export function Header({
  navigation,
  logo,
  actions,
  className,
  mobileMenuContent,
  mobileMenuOpen,
  onMobileMenuOpenChange,
  fixed,
  sticky,
  containerClassName,
  ...rest
}: HeaderProps) {
  // v3 positioning props. AppHeader lives in Layout's header grid area and
  // positions itself, so these no longer apply; consumed here so they are not
  // forwarded onto the DOM node.
  void fixed;
  void sticky;
  void containerClassName;

  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = mobileMenuOpen !== undefined;

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onMobileMenuOpenChange?.(next);
    },
    [isControlled, onMobileMenuOpenChange],
  );

  const ctx = useMemo(() => ({ closeMobileMenu: () => setOpen(false) }), [setOpen]);
  const open = isControlled ? mobileMenuOpen : uncontrolledOpen;

  return (
    <MobileMenuContext.Provider value={ctx}>
      <AppHeader
        className={className}
        desktopLogo={logo}
        tabs={navigation}
        actions={actions}
        mobileMenu={
          mobileMenuContent && (
            <div className="relative">
              <button
                type="button"
                aria-label="Toggle menu"
                aria-expanded={open}
                className="px-2 py-1 text-foreground"
                onClick={() => setOpen(!open)}
              >
                ☰
              </button>
              {open && (
                <div className="absolute left-0 top-full z-50 mt-2 min-w-48 rounded-lg border border-border bg-background p-2">
                  {mobileMenuContent}
                </div>
              )}
            </div>
          )
        }
        {...rest}
      />
    </MobileMenuContext.Provider>
  );
}

/* -------------------------------------------------------------------- logo */

export function AppLogoLink({ appName, className }: { appName?: string; className?: string }) {
  const src = `${STATIC_SERVER}/logo/logo_monochrome_white.png`;
  const src2x = `${STATIC_SERVER}/logo/logo_monochrome_white@2x.png`;

  return (
    <BaseLink size="unset" variant="unset" color="main" href="/" className="inline-flex">
      <NavBarLogo
        src={src}
        srcSet={`${src} 1x, ${src2x} 2x, ${src2x} 3x`}
        alt={appName ?? "Gearbox"}
        style={{ height: "32px" }}
        className={cn("w-auto cursor-pointer", className)}
      />
    </BaseLink>
  );
}

/* ------------------------------------------------------------------ footer */

export interface GearboxFooterLinks {
  termsOfService?: string;
  privacyNotice?: string;
  riskDisclosure?: string;
}

export interface GearboxFooterProps {
  appName?: string;
  legalAppName?: string;
  legalReferences?: GearboxFooterLinks;
  legalContent?: ReactNode;
  className?: string;
  version?: string;
  discordAddr?: string;
  landingAddr?: string;
  twitterAddr?: string;
  telegramAddr?: string;
  blockSyncProps?: unknown;
  onPress?: () => void;
  showLegalLinks?: boolean;
  showDeveloperLinks?: boolean;
}

const legalLinkClassName = "underline transition-colors hover:text-foreground";

/**
 * AppFooter owns its own markup and link list. The app's own legal pages are
 * folded into that list under the documents' own titles, and the legal notice
 * takes the copyright slot.
 */
export function GearboxFooter({
  className,
  legalAppName,
  legalReferences,
  legalContent,
  showLegalLinks = true,
  showDeveloperLinks = true,
}: GearboxFooterProps) {
  const links = useMemo(() => {
    const out: Array<{ label: string; href: string }> = [];
    if (showDeveloperLinks) {
      out.push({ label: "Docs", href: "https://docs.gearbox.finance" });
      out.push({ label: "Support", href: "https://discord.com/invite/gearbox" });
    }
    if (showLegalLinks) {
      if (legalReferences?.termsOfService)
        out.push({ label: "Terms of Service", href: legalReferences.termsOfService });
      if (legalReferences?.privacyNotice)
        out.push({ label: "Privacy Notice", href: legalReferences.privacyNotice });
      if (legalReferences?.riskDisclosure)
        out.push({ label: "Risk Disclosure", href: legalReferences.riskDisclosure });
    }
    return out;
  }, [legalReferences, showDeveloperLinks, showLegalLinks]);

  const { termsOfService, privacyNotice, riskDisclosure } = legalReferences ?? {};
  const legalNotice =
    legalContent ??
    (legalAppName && termsOfService && privacyNotice && riskDisclosure ? (
      <>
        Any use of and/or interaction with the {legalAppName} is subject to the{" "}
        <a href={termsOfService} className={legalLinkClassName}>
          Terms of Service
        </a>{" "}
        and{" "}
        <a href={privacyNotice} className={legalLinkClassName}>
          Privacy Notice
        </a>
        , and acceptance of risks described in the{" "}
        <a href={riskDisclosure} className={legalLinkClassName}>
          Risk Disclosure Statement
        </a>
        .
      </>
    ) : undefined);

  return <AppFooter className={className} links={links} copyright={legalNotice} />;
}

/* ------------------------------------------------------------------ navbar */

export interface NavbarOverflowItem {
  id: string;
  label: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export interface NavbarWithOverflowProps {
  items: NavbarOverflowItem[];
  moreLabel?: ReactNode;
  className?: string;
}

/**
 * Header tabs. ui-kit 4 renders these with TabControl, which draws the accent
 * underline under the active tab.
 */
export function NavbarWithOverflow({ items, className }: NavbarWithOverflowProps) {
  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.active),
  );

  const tabs = useMemo(
    () => items.map((i) => ({ id: i.id, item: <AppBarNavItem>{i.label}</AppBarNavItem> })),
    [items],
  );

  const state = useMemo(
    () => ({
      id: items[activeIndex]?.id ?? "",
      index: activeIndex,
      handleTabChange: (id: string) => {
        items.find((i) => i.id === id)?.onClick?.();
      },
    }),
    [items, activeIndex],
  );

  return <TabControl className={className} tabs={tabs} state={state} />;
}

/* -------------------------------------------------------------- page shell */

export interface PageLayoutProps {
  children: ReactNode;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  backButton?: { href: string; text?: string; onClick?: () => void };
  actionButton?: ReactNode;
  maxContainerWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  containerClassName?: string;
}

export function PageLayout({
  children,
  title,
  description,
  icon,
  backButton,
  actionButton,
  containerClassName,
}: PageLayoutProps) {
  return (
    <Container className={cn("py-6", containerClassName)}>
      {backButton && (
        <div className="mb-4">
          <BackButton
            href={backButton.href}
            onClick={backButton.onClick}
            text={backButton.text ?? "Back"}
          />
        </div>
      )}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          {icon}
          <div>
            <h1 className="text-2xl font-semibold">{title}</h1>
            {description}
          </div>
        </div>
        {actionButton}
      </div>
      {children}
    </Container>
  );
}
