import { AppShell } from "@/components/shell/app-shell";

/** Chrome (sidebar + top bar) for every /app page except the full-screen interview room. */
export default function ShellLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
