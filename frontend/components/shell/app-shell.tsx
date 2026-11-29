"use client";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { usePathname } from "next/navigation";
import { Command, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useLocalStorage } from "@/lib/use-local-storage";
import { cn, focusRing } from "@/lib/utils";
import { CommandPalette } from "./command-palette";
import { CreditsPill } from "./credits-pill";
import { Notifications } from "./notifications";
import { Sidebar } from "./sidebar";
import { UserMenu } from "./user-menu";
import { crumbs } from "./nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useLocalStorage<boolean>("ml_sidebar_collapsed", false);
  const [drawer, setDrawer] = React.useState(false);
  const [palette, setPalette] = React.useState(false);
  const trail = crumbs(pathname);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-border transition-[width] duration-200 ease-soft lg:block",
          collapsed ? "w-16" : "w-[248px]",
        )}
      >
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </aside>

      {/* Mobile drawer */}
      <DialogPrimitive.Root open={drawer} onOpenChange={setDrawer}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[6px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-[272px] border-r border-border-strong shadow-pop outline-none duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-left data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left"
          >
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <Sidebar mobile onNavigate={() => setDrawer(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className={cn("flex min-h-dvh flex-col transition-[padding] duration-200 ease-soft", collapsed ? "lg:pl-16" : "lg:pl-[248px]")}>
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-bg/75 px-4 backdrop-blur-xl sm:px-6">
          <Button variant="subtle" size="icon-sm" className="lg:hidden" aria-label="Open navigation" onClick={() => setDrawer(true)}>
            <Menu />
          </Button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1 overflow-hidden">
            <ol className="flex min-w-0 items-center gap-2 text-[14px]">
              {trail.map((c, i) => (
                <li key={c} className="flex min-w-0 items-center gap-2" aria-current={i === trail.length - 1 ? "page" : undefined}>
                  {i > 0 && <span aria-hidden className="text-fg-3">/</span>}
                  <span className={cn("truncate", i === trail.length - 1 ? "font-medium text-fg" : "text-fg-3")}>{c}</span>
                </li>
              ))}
            </ol>
          </nav>

          <button
            type="button" onClick={() => setPalette(true)} aria-label="Search (Command K)"
            className={cn("hidden h-9 w-56 items-center gap-2.5 rounded-full border border-border-strong bg-surface/80 px-3.5 text-[13px] text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg-2 md:flex", focusRing)}
          >
            <Search className="size-3.5" /> Search
            <span className="ml-auto flex gap-1"><Kbd><Command className="size-3" /></Kbd><Kbd>K</Kbd></span>
          </button>
          <Button variant="ghost" size="icon" className="size-9 rounded-full md:hidden" aria-label="Search" onClick={() => setPalette(true)}>
            <Search />
          </Button>
          <CreditsPill />
          <Notifications />
          <UserMenu />
        </header>

        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:py-10">{children}</main>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette} />
    </div>
  );
}
