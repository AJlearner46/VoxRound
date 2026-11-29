import { PageHeader } from "@/components/primitives/page-header";
import { SettingsNav } from "@/components/settings/nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title="Settings" description="Your profile, interview defaults, devices and account." />
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        <SettingsNav />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
