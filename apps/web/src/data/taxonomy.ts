import type { Category, Collection, ProprietaryApp } from "@/lib/types";

/**
 * Editorial taxonomy lives in git rather than the database: changes to how
 * the catalog is organised go through review like any other code change.
 */

export const CATEGORIES: Category[] = [
  { slug: "browsers", name: "Web browsers", description: "Browse the web without handing your history to an ad company." },
  { slug: "productivity", name: "Notes & productivity", description: "Notes, knowledge bases, tasks and focus tools." },
  { slug: "office", name: "Office & documents", description: "Documents, spreadsheets and presentations." },
  { slug: "design", name: "Design & photo", description: "Image editing, illustration, 3D and photo workflows." },
  { slug: "video", name: "Video", description: "Record, edit, stream and convert video." },
  { slug: "media", name: "Players & media servers", description: "Watch and listen to your own library, on any device." },
  { slug: "audio", name: "Music & audio", description: "Record, produce, notate and play music." },
  { slug: "development", name: "Developer tools", description: "Editors, terminals, API clients and databases." },
  { slug: "security", name: "Privacy & security", description: "Passwords, two-factor codes and encryption." },
  { slug: "communication", name: "Chat & email", description: "Messaging, calls, email and remote help." },
  { slug: "files", name: "Files, photos & sync", description: "Share, back up and sync files and photos." },
  { slug: "utilities", name: "System utilities", description: "Small tools that make your computer nicer to use." },
  { slug: "reading", name: "Reading & podcasts", description: "E-books, documents and podcasts." },
  { slug: "maps", name: "Maps & travel", description: "Offline maps and navigation without tracking." },
];

export const PROPRIETARY: ProprietaryApp[] = [
  { slug: "photoshop", name: "Photoshop", useCase: "photo editing" },
  { slug: "illustrator", name: "Illustrator", useCase: "vector illustration" },
  { slug: "lightroom", name: "Lightroom", useCase: "photo developing" },
  { slug: "premiere-pro", name: "Premiere Pro", useCase: "video editing" },
  { slug: "final-cut-pro", name: "Final Cut Pro", useCase: "video editing" },
  { slug: "camtasia", name: "Camtasia", useCase: "screen recording" },
  { slug: "figma", name: "Figma", useCase: "interface design" },
  { slug: "autocad", name: "AutoCAD", useCase: "CAD and 3D modelling" },
  { slug: "maya", name: "Autodesk Maya", useCase: "3D animation" },
  { slug: "microsoft-office", name: "Microsoft Office", useCase: "documents and spreadsheets" },
  { slug: "notion", name: "Notion", useCase: "notes and wikis" },
  { slug: "evernote", name: "Evernote", useCase: "note taking" },
  { slug: "onenote", name: "OneNote", useCase: "note taking" },
  { slug: "obsidian", name: "Obsidian", useCase: "linked notes" },
  { slug: "todoist", name: "Todoist", useCase: "task lists" },
  { slug: "google-chrome", name: "Google Chrome", useCase: "web browsing" },
  { slug: "arc", name: "Arc", useCase: "web browsing" },
  { slug: "1password", name: "1Password", useCase: "password management" },
  { slug: "lastpass", name: "LastPass", useCase: "password management" },
  { slug: "authy", name: "Authy", useCase: "two-factor codes" },
  { slug: "dropbox", name: "Dropbox", useCase: "file sync" },
  { slug: "google-drive", name: "Google Drive", useCase: "file sync" },
  { slug: "google-photos", name: "Google Photos", useCase: "photo backup" },
  { slug: "airdrop", name: "AirDrop", useCase: "sharing files nearby" },
  { slug: "utorrent", name: "uTorrent", useCase: "downloading torrents" },
  { slug: "winrar", name: "WinRAR", useCase: "opening archives" },
  { slug: "whatsapp", name: "WhatsApp", useCase: "private messaging" },
  { slug: "slack", name: "Slack", useCase: "team chat" },
  { slug: "discord", name: "Discord", useCase: "community chat" },
  { slug: "zoom", name: "Zoom", useCase: "video calls" },
  { slug: "outlook", name: "Outlook", useCase: "email" },
  { slug: "teamviewer", name: "TeamViewer", useCase: "remote desktop" },
  { slug: "vs-code", name: "Visual Studio Code", useCase: "code editing" },
  { slug: "sublime-text", name: "Sublime Text", useCase: "code editing" },
  { slug: "postman", name: "Postman", useCase: "API testing" },
  { slug: "datagrip", name: "DataGrip", useCase: "database management" },
  { slug: "docker-desktop", name: "Docker Desktop", useCase: "running containers" },
  { slug: "plex", name: "Plex", useCase: "streaming your media library" },
  { slug: "youtube", name: "YouTube app", useCase: "watching YouTube" },
  { slug: "adobe-audition", name: "Adobe Audition", useCase: "audio editing" },
  { slug: "fl-studio", name: "FL Studio", useCase: "music production" },
  { slug: "pro-tools", name: "Pro Tools", useCase: "audio recording" },
  { slug: "kindle", name: "Kindle app", useCase: "reading e-books" },
  { slug: "google-maps", name: "Google Maps", useCase: "maps and navigation" },
  { slug: "ccleaner", name: "CCleaner", useCase: "cleaning up disk space" },
  { slug: "snagit", name: "Snagit", useCase: "screenshots" },
  { slug: "magnet", name: "Magnet", useCase: "window snapping" },
  { slug: "istat-menus", name: "iStat Menus", useCase: "system monitoring" },
  { slug: "textexpander", name: "TextExpander", useCase: "text snippets" },
  { slug: "alfred", name: "Alfred", useCase: "app launching" },
];

export const COLLECTIONS: Collection[] = [
  {
    slug: "switching-from-windows-or-mac",
    title: "Your first open-source setup",
    description: "Seven apps that cover what most people do every day: browse, write, chat, keep passwords and watch video.",
    apps: ["firefox", "libreoffice", "bitwarden", "signal", "vlc", "thunderbird", "localsend"],
    tone: "blue",
  },
  {
    slug: "creative-studio",
    title: "A complete creative studio",
    description: "Photo, illustration, 3D, video and sound without a subscription.",
    apps: ["krita", "gimp", "inkscape", "blender", "darktable", "kdenlive", "audacity", "obs-studio"],
    tone: "black",
  },
  {
    slug: "degoogle-your-phone",
    title: "Take back your Android phone",
    description: "Replace the default apps with ones that don't track you. Most install straight from F-Droid.",
    apps: ["fdroid", "organic-maps", "newpipe", "aegis", "antennapod", "keepassdx", "fossify-gallery", "osmand"],
    tone: "white",
  },
  {
    slug: "developer-toolkit",
    title: "The developer's toolkit",
    description: "Editors, terminals and clients that respect your machine and your data.",
    apps: ["zed", "neovim", "vscodium", "wezterm", "bruno", "dbeaver", "podman-desktop", "termux"],
    tone: "black",
  },
  {
    slug: "own-your-photos-and-files",
    title: "Own your photos and files",
    description: "Sync and back up across devices without renting space from a big platform.",
    apps: ["immich", "ente", "syncthing", "nextcloud", "localsend", "cryptomator"],
    tone: "blue",
  },
  {
    slug: "notes-that-stay-yours",
    title: "Notes that stay yours",
    description: "Local-first notebooks and knowledge bases that save plain files you control.",
    apps: ["logseq", "joplin", "appflowy", "trilium", "siyuan", "zettlr", "standard-notes"],
    tone: "white",
  },
];

export const categoryBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug);
export const proprietaryBySlug = (slug: string) => PROPRIETARY.find((p) => p.slug === slug);
export const collectionBySlug = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

/** Editorial features for the Discover page: one app, one headline, a reason to care. */
export interface FeaturedStory {
  slug: string;
  label: string;
  headline: string;
  blurb: string;
}

export const FEATURED_STORIES: FeaturedStory[] = [
  {
    slug: "blender",
    label: "Editor’s choice",
    headline: "A whole 3D studio, free forever",
    blurb: "Model, animate and render at film quality. Blender is used by major studios and costs nothing, for anyone, for any purpose.",
  },
  {
    slug: "localsend",
    label: "Quietly brilliant",
    headline: "AirDrop for every device you own",
    blurb: "Send photos and files between a Mac, a Windows laptop and an Android phone over your own Wi-Fi. No account, no cloud.",
  },
];
