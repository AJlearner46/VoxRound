export const SETTINGS_TABS = [
  { id: "profile", label: "Profile" },
  { id: "preferences", label: "Preferences" },
  { id: "audio", label: "Audio" },
  { id: "providers", label: "AI providers" },
  { id: "security", label: "Security" },
  { id: "privacy", label: "Data & privacy" },
  { id: "notifications", label: "Notifications" },
] as const;

export type SettingsTabId = (typeof SETTINGS_TABS)[number]["id"];

export const isSettingsTab = (s: string): s is SettingsTabId => SETTINGS_TABS.some((t) => t.id === s);
