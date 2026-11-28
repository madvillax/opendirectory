/**
 * Appearance and sidebar preferences: stored in localStorage and mirrored on
 * <html> as data attributes. Shared by the server layout (inline script) and
 * the client toggles, so it must not live in a "use client" module.
 */
export const THEME_KEY = "od-theme";
export const SIDEBAR_KEY = "od-sidebar";
export const PREFS_EVENT = "od-prefs";

/** Runs in <head> before first paint: no theme flash, no sidebar pop-in. */
export const PREFS_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")d.dataset.theme=t;if(localStorage.getItem("${SIDEBAR_KEY}")==="closed")d.dataset.sidebar="closed";}catch(e){}})();`;
