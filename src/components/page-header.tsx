import { Link } from "./link";
import type { ReactNode } from "react";

/** `wide` is for image grids that should use the whole window, like the masonry feeds. */
export function Container({ children, className = "", wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  const width = wide ? "max-w-[1680px] px-5 lg:px-8" : "max-w-[1120px] px-5 sm:px-10";
  return <div className={`mx-auto w-full ${width} ${className}`}>{children}</div>;
}

export function PageHeader({
  title,
  intro,
  crumbs,
  children,
  wide = false,
}: {
  title: ReactNode;
  intro?: ReactNode;
  crumbs?: { href: string; label: string }[];
  children?: ReactNode;
  wide?: boolean;
}) {
  // Top padding lines the title up with the search field floating at the top right.
  return (
    <Container wide={wide} className="pb-6 pt-6 lg:pt-[26px] [&>*]:lg:pr-[320px]">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="mb-3 text-[0.88rem] text-muted">
          {crumbs.map((c, i) => (
            <span key={c.href}>
              {i > 0 && <span aria-hidden="true"> › </span>}
              <Link href={c.href} className="hover:text-ink">
                {c.label}
              </Link>
            </span>
          ))}
        </nav>
      )}
      <h1 className="font-display text-[1.75rem] leading-tight">{title}</h1>
      {intro && <p className="mt-1 max-w-2xl text-[1.05rem] text-muted">{intro}</p>}
      {children}
    </Container>
  );
}

export function SectionHeading({ title, href, linkLabel, sub }: { title: string; href?: string; linkLabel?: string; sub?: ReactNode }) {
  return (
    <div className="mb-5 border-t border-line pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[1.6rem]">{title}</h2>
        {href && (
          <Link href={href} className="prose-link shrink-0 text-[0.92rem]">
            {linkLabel ?? "See all"}
          </Link>
        )}
      </div>
      {sub && <p className="mt-1 max-w-2xl text-[0.93rem] text-muted">{sub}</p>}
    </div>
  );
}
