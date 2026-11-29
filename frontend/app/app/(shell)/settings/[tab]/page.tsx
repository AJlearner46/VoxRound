import { notFound } from "next/navigation";
import { SETTINGS_TABS, isSettingsTab } from "@/components/settings/tabs";
import { ProfileTab } from "@/components/settings/profile-tab";
import { PreferencesTab } from "@/components/settings/preferences-tab";
import { AudioTab } from "@/components/settings/audio-tab";
import { ProvidersTab } from "@/components/settings/providers-tab";
import { SecurityTab } from "@/components/settings/security-tab";
import { PrivacyTab } from "@/components/settings/privacy-tab";
import { NotificationsTab } from "@/components/settings/notifications-tab";

export const dynamicParams = false;
export const generateStaticParams = () => SETTINGS_TABS.map((t) => ({ tab: t.id }));

export default async function SettingsTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!isSettingsTab(tab)) notFound();
  switch (tab) {
    case "profile": return <ProfileTab />;
    case "preferences": return <PreferencesTab />;
    case "audio": return <AudioTab />;
    case "providers": return <ProvidersTab />;
    case "security": return <SecurityTab />;
    case "privacy": return <PrivacyTab />;
    case "notifications": return <NotificationsTab />;
  }
}
