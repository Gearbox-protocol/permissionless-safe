"use client";

// ui-kit 4 dropped the `/next` entrypoint; its NavigationProvider now takes the
// router primitives directly, so this adapts Next's App Router hooks to it.

import { MarkdownText, NavigationProvider } from "@gearbox-protocol/ui-kit";
import { ComponentType, forwardRef, useMemo } from "react";

interface LinkProps {
  href: string;
  children?: React.ReactNode;
  className?: string;
}

// ui-kit renders the adapter's Link react-router style, with `to`. next/link
// requires `href`, and throws on an undefined one, so translate the prop.
interface AdapterLinkProps extends Omit<React.ComponentProps<"a">, "href"> {
  to?: string;
  href?: string;
}

function createLinkAdapter(Link: ComponentType<LinkProps>) {
  const Adapted = forwardRef<HTMLAnchorElement, AdapterLinkProps>(
    ({ to, href, ...rest }, ref) => {
      const NextLink = Link as unknown as ComponentType<Record<string, unknown>>;
      return <NextLink {...rest} ref={ref} href={to ?? href ?? "#"} />;
    },
  );
  Adapted.displayName = "NextNavigationLink";
  return Adapted;
}

export interface NextNavigationProviderProps {
  children: React.ReactNode;
  Link: ComponentType<LinkProps>;
  useRouter: () => { push: (href: string) => void };
  usePathname: () => string;
}

export function NextNavigationProvider({
  children,
  Link,
  useRouter: useNextRouter,
  usePathname: useNextPathname,
}: NextNavigationProviderProps) {
  const AdaptedLink = useMemo(() => createLinkAdapter(Link), [Link]);

  // Named `use*` so they read as hooks to both React and eslint: ui-kit calls
  // them during its own render, not inside a callback.
  function useLocation() {
    return { pathname: useNextPathname(), hash: "" };
  }

  function useNavigate() {
    const router = useNextRouter();
    return (to: string) => router.push(to);
  }

  return (
    <NavigationProvider Link={AdaptedLink} useLocation={useLocation} useNavigate={useNavigate}>
      {children}
    </NavigationProvider>
  );
}

export interface NextMarkdownViewerProps {
  content: string;
  title?: string;
  className?: string;
}

/** ui-kit 4's MarkdownText has no `title`, so the heading is rendered here. */
export function NextMarkdownViewer({ content, title, className }: NextMarkdownViewerProps) {
  return (
    <div className={className}>
      {title && <h1 className="mb-4 text-2xl font-semibold">{title}</h1>}
      <MarkdownText content={content} />
    </div>
  );
}
