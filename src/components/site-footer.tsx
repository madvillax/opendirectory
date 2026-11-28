import { Link } from "./link";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line">
      <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-3 px-5 py-8 text-[0.85rem] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-10">
        <p>opendirectory. Open-source software, made easy to find.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li>
            <Link href="/about" className="hover:text-ink">
              How we choose apps
            </Link>
          </li>
          <li>
            <Link href="/about#api" className="hover:text-ink">
              Public API
            </Link>
          </li>
          <li>
            <Link href="/submit" className="hover:text-ink">
              Submit an app
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
