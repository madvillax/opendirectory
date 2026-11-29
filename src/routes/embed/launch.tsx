import { createFileRoute } from "@tanstack/react-router";
import { seo } from "@/lib/seo";

/**
 * Bare video player for X's player card (twitter:player). X loads this page in
 * an iframe inside the tweet, so it has no app chrome and fills the frame.
 * Muted-by-default autoplay is left off: the viewer presses play.
 */
export const Route = createFileRoute("/embed/launch")({
  head: () => ({
    meta: seo({ title: "Launch film", noindex: true }),
  }),
  component: LaunchEmbed,
});

function LaunchEmbed() {
  return (
    <div className="fixed inset-0 grid place-items-center bg-black">
      <video
        className="size-full object-contain"
        src="/og/opendirectory-launch.mp4"
        poster="/og/opendirectory-og.png"
        controls
        playsInline
        preload="metadata"
        aria-label="opendirectory launch film"
      />
    </div>
  );
}
