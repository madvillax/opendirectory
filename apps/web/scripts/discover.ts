/**
 * Runs the weekly OSS discovery agent.
 *
 *   GITHUB_TOKEN=... ANTHROPIC_API_KEY=... bun run discover
 *   bun run discover -- --max 20
 *
 * Scheduled weekly by .github/workflows/weekly.yml. Results land in the
 * editor queue at /admin; nothing is published without a human approving it.
 */
import { runDiscovery } from "@/lib/discovery";
import { notifySiteOfCatalogChange } from "@/lib/notify-site";

const maxIdx = process.argv.indexOf("--max");
const maxCandidates = maxIdx > -1 ? Number(process.argv[maxIdx + 1]) : undefined;

const summary = await runDiscovery({ maxCandidates, log: (l) => console.log(l) });
console.log(`\nRun #${summary.runId}: ${summary.queued} candidates waiting for review at /admin.`);
await notifySiteOfCatalogChange();
