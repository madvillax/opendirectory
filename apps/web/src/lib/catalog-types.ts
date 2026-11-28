import type { Health } from "./health";
import type { App } from "./types";

/** An app as served to the UI and the public API: catalog data plus computed health. */
export type CatalogApp = App & { health: Health };
