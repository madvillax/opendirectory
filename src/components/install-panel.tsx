import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { PLATFORM_LABELS, type InstallOption, type Platform } from "@/lib/types";
import { useViewer } from "./viewer";

const ORDER: Platform[] = ["macos", "windows", "linux", "android", "ios", "web"];

function CopyButton({ text, onCopy }: { text: string; onCopy?: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          onCopy?.();
          setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard can be blocked (permissions, insecure origin); the command stays selectable.
        }
      }}
      aria-label={copied ? "Copied" : "Copy command"}
      className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[0.82rem] text-muted transition-colors hover:bg-paper hover:text-ink"
    >
      {copied ? <Check size={14} strokeWidth={2} className="text-good" /> : <Copy size={14} strokeWidth={1.8} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function InstallPanel({
  slug,
  name,
  install,
  platforms,
  repoUrl,
}: {
  slug: string;
  name: string;
  install: InstallOption[];
  platforms: Platform[];
  repoUrl: string;
}) {
  const available = ORDER.filter((p) => platforms.includes(p) || install.some((i) => i.platform === p));
  const [active, setActive] = useState<Platform>(available[0] ?? "web");
  const options = install.filter((i) => i.platform === active);
  // Signed-in users: following a download link (or copying a command) adds the app to "Installed".
  const { markInstalled } = useViewer();
  const recordInstall = () => markInstalled(slug, true, active);

  return (
    <section id="install" aria-labelledby="install-heading" className="scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="install-heading" className="font-display text-[1.6rem]">
          Get {name}
        </h2>
        {/* Segmented control, macOS style. */}
        <div role="tablist" aria-label="Choose your platform" className="inline-flex rounded-lg bg-surface p-0.5">
          {available.map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={active === p}
              onClick={() => setActive(p)}
              className={`rounded-md px-3.5 py-1 text-[0.85rem] transition-all ${
                active === p ? "bg-paper text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-muted hover:text-ink"
              }`}
            >
              {PLATFORM_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      <div role="tabpanel" className="mt-5 divide-y divide-line rounded-2xl border border-line">
        {options.length === 0 ? (
          <p className="p-5 text-[0.93rem] text-muted">
            Installers for {PLATFORM_LABELS[active]} are listed on the project&apos;s{" "}
            <a className="prose-link" href={repoUrl} target="_blank" rel="noreferrer">
              source page
            </a>
            .
          </p>
        ) : (
          options.map((o, i) => (
            <div key={`${o.kind}-${i}`} className="p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{o.label}</span>
                {o.url && (
                  <a
                    href={o.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={recordInstall}
                    className="inline-flex items-center gap-1 text-[0.88rem] text-blue-ink hover:underline"
                  >
                    {o.kind === "web" ? "Open" : o.command ? "Package page" : "Download"}
                    <ExternalLink size={13} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                )}
              </div>
              {o.command && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface py-1.5 pl-4 pr-1.5">
                  <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[0.84rem] text-ink">
                    {o.command}
                  </code>
                  <CopyButton text={o.command} onCopy={recordInstall} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
