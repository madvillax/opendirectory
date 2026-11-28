import { Check, Plus } from "lucide-react";
import { useViewer } from "./viewer";

/** "Mark as installed" / "Installed" pill for signed-in users. Hidden when signed out. */
export function InstalledToggle({ slug }: { slug: string }) {
  const { viewer, installed, markInstalled } = useViewer();
  if (!viewer) return null;
  const on = installed.has(slug);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => markInstalled(slug, !on)}
      title={on ? "Remove from your installed apps" : "Add to your installed apps"}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.88rem] transition-colors ${
        on ? "bg-surface text-ink" : "text-muted hover:bg-hover hover:text-ink"
      }`}
    >
      {on ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : <Plus size={15} strokeWidth={1.8} aria-hidden="true" />}
      {on ? "Installed" : "Mark as installed"}
    </button>
  );
}
