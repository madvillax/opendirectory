import { Link as RouterLink } from "@tanstack/react-router";
import type { AnchorHTMLAttributes } from "react";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

/**
 * An internal link from a URL string ("/apps?platform=linux#install").
 *
 * Most links here are built from data (slugs, filter combinations), so this
 * splits the string into the router's path, search and hash. Navigation stays
 * client-side and is preloaded on hover, like any TanStack <Link>.
 */
export function Link({ href, ...rest }: Props) {
  const url = new URL(href, "http://local");
  const search = Object.fromEntries(url.searchParams);
  const hash = url.hash ? url.hash.slice(1) : undefined;
  return (
    <RouterLink
      // The path is dynamic, so it can't be checked against the route tree.
      to={url.pathname as string}
      search={search as never}
      hash={hash}
      {...rest}
    />
  );
}
