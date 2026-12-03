import { useLocation, useRouter } from "@tanstack/react-router";
import { Heart, LogOut, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Link } from "./link";
import { useViewer } from "./viewer";

function Avatar({ name, image, size = 30 }: { name: string; image: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (image && !broken) {
    return (
      <img
        src={image}
        alt=""
        width={size}
        height={size}
        // Google avatar URLs refuse requests that carry a referrer from other sites.
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="flex items-center justify-center rounded-full bg-ink text-[0.8rem] text-paper"
      style={{ width: size, height: size }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

/** "Sign in" when signed out; otherwise an avatar with My apps, Review queue (editors) and Sign out. */
export function UserMenu() {
  const { viewer } = useViewer();
  const href = useLocation({ select: (l) => l.href });
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!viewer) {
    return (
      <Link
        href={`/sign-in?redirect=${encodeURIComponent(href.startsWith("/sign-in") ? "/me" : href)}`}
        // One distinct sign-in URL per page; keep crawlers from following them.
        rel="nofollow"
        className="whitespace-nowrap rounded-full bg-ink px-3.5 py-1.5 text-[0.88rem] text-paper hover:opacity-85"
      >
        Sign in
      </Link>
    );
  }

  const item = "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.92rem] hover:bg-hover";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${viewer.name}`}
        className="flex size-9 items-center justify-center rounded-full hover:bg-hover"
      >
        <Avatar name={viewer.name} image={viewer.image} />
      </button>
      {open && (
        <div
          role="menu"
          className="fade-in absolute right-0 top-11 z-40 w-60 rounded-2xl border border-line bg-paper p-1.5 shadow-[var(--glass-shadow)]"
        >
          <div className="px-3 pb-2 pt-1.5">
            <p className="truncate text-[0.95rem]">{viewer.name}</p>
            <p className="truncate text-[0.82rem] text-muted">{viewer.email}</p>
          </div>
          <div className="border-t border-line-soft pt-1.5">
            <Link href="/me" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <Heart size={16} strokeWidth={1.7} aria-hidden="true" /> My apps
            </Link>
            {viewer.isEditor && (
              <Link href="/admin" role="menuitem" className={item} onClick={() => setOpen(false)}>
                <ShieldCheck size={16} strokeWidth={1.7} aria-hidden="true" /> Review queue
              </Link>
            )}
            <button
              type="button"
              role="menuitem"
              className={`${item} w-full text-left`}
              onClick={async () => {
                setOpen(false);
                await authClient.signOut();
                // Private pages shouldn't stay on screen after signing out.
                if (href.startsWith("/me") || href.startsWith("/admin")) await router.navigate({ to: "/" });
                await router.invalidate();
              }}
            >
              <LogOut size={16} strokeWidth={1.7} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
