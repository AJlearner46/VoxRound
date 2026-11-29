"use client";
import * as React from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import {
  Activity, ArrowRight, Clock, Command as CommandIcon, CreditCard, History, LogOut, Mic, Plus, Settings, Sparkles, Target, User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";

import { GlassCard } from "@/components/primitives/glass-card";
import { SilverHeading } from "@/components/primitives/silver-heading";
import { GlowBackdrop } from "@/components/primitives/glow-backdrop";
import { MonoNumber } from "@/components/primitives/mono-number";
import { StatCard } from "@/components/primitives/stat-card";
import { EmptyState } from "@/components/primitives/empty-state";
import { PageHeader } from "@/components/primitives/page-header";
import { VoiceOrb, type OrbState } from "@/components/primitives/voice-orb";
import { chart } from "@/components/primitives/chart-theme";
import { EASE } from "@/lib/utils";

const SWATCHES: { group: string; items: [string, string][] }[] = [
  { group: "Surfaces", items: [["bg", "#050506"], ["elevated", "#0B0B0D"], ["surface", "#111114"], ["surface-2", "#17171B"], ["surface-3", "#1E1E23"]] },
  { group: "Text", items: [["fg", "#EDEDEF"], ["fg-2", "#A1A1AA"], ["fg-3", "#85858F"], ["silver-from", "#FFFFFF"], ["silver-to", "#8E8E96"]] },
  { group: "Accent & orb", items: [["accent", "#6B4C8C"], ["accent-hover", "#7B5A9E"], ["ring", "#A184CC"], ["orb-violet", "#8B5CF6"], ["orb-teal", "#5EEAD4"], ["orb-magenta", "#C026D3"]] },
  { group: "Semantic", items: [["success", "#4ADE80"], ["warning", "#FBBF24"], ["danger", "#F87171"], ["info", "#7DD3FC"]] },
];

const SERIES = [52, 58, 55, 63, 61, 70, 68, 74, 79, 77, 84].map((score, i) => ({ session: `S${i + 1}`, score }));
const ORB_STATES: OrbState[] = ["idle", "listening", "thinking", "speaking"];

export function UiShowcase() {
  const [orbState, setOrbState] = React.useState<OrbState>("listening");
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [progress, setProgress] = React.useState(64);
  const levelRef = React.useRef(0);

  // Simulated audio amplitude, written to a ref at 60fps. No React re-renders.
  React.useEffect(() => {
    let id = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const t = (now - t0) / 1000;
      const speech = Math.max(0, Math.sin(t * 2.1) * 0.5 + Math.sin(t * 5.3) * 0.3 + Math.sin(t * 11.7) * 0.2);
      levelRef.current = Math.min(1, speech * 0.9);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <TooltipProvider>
      <div className="relative min-h-screen overflow-x-clip">
        {/* Top bar */}
        <div className="sticky top-0 z-40 border-b border-border bg-bg/70 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
            <div className="flex items-center gap-3">
              <span className="size-2.5 rounded-full bg-[radial-gradient(circle_at_30%_30%,#C4B5FD,#6B4C8C)] shadow-[0_0_12px_var(--accent-glow)]" />
              <span className="text-[14px] font-semibold tracking-[-0.02em]">VoxRound</span>
              <Badge variant="outline" mono>/dev/ui</Badge>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPaletteOpen(true)}>
              <CommandIcon /> Search <Kbd>⌘K</Kbd>
            </Button>
          </div>
        </div>

        <main className="mx-auto flex max-w-6xl flex-col gap-24 px-5 pb-32 pt-16">
          {/* Hero */}
          <section className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <GlowBackdrop position="center" size={760} className="left-[75%] top-1/2 max-lg:hidden" />
            <div className="flex flex-col gap-6">
              <Badge variant="accent" dot className="self-start">Design system · v0</Badge>
              <SilverHeading as="h1" size="hero">Quiet. Precise. Alive.</SilverHeading>
              <p className="max-w-lg text-[16px] leading-relaxed text-fg-2">
                Graphite surfaces, silver type, one plum accent. Every primitive below is built from the same tokens, so
                every screen of VoxRound looks like one product.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="lg" onClick={() => toast.success("Interview started", { description: "Mic connected · 620ms" })}>
                  <Mic /> Start interview
                </Button>
                <Button size="lg" variant="ghost">Watch demo <ArrowRight /></Button>
              </div>
            </div>
            <div className="relative flex justify-center py-6">
              <VoiceOrb state={orbState} levelRef={levelRef} size={300} />
            </div>
          </section>

          {/* Voice orb */}
          <Section title="Voice Orb" desc="Layered radial gradients + framer-motion, no images. Amplitude is read from a ref in rAF, so audio never re-renders React. Honors prefers-reduced-motion.">
            <GlassCard padding="lg" radius="panel" className="relative overflow-hidden">
              <GlowBackdrop position="top" size={520} intensity={0.5} />
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {ORB_STATES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setOrbState(s)}
                    aria-pressed={orbState === s}
                    className="group flex flex-col items-center gap-5 rounded-card border border-transparent px-2 py-6 transition-colors duration-200 hover:bg-white/[0.03] aria-pressed:border-border-strong aria-pressed:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <VoiceOrb state={s} levelRef={levelRef} size={132} />
                    <span className="flex flex-col items-center gap-1">
                      <span className="text-[14px] font-medium capitalize text-fg">{s}</span>
                      <span className="text-[12px] text-fg-3">
                        {{ idle: "Slow breathing", listening: "Teal · mic ripples", thinking: "Violet swirl", speaking: "Magenta · TTS pulse" }[s]}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-8 border-t border-border pt-6">
                {[28, 48, 72].map((n) => (
                  <VoiceOrb key={n} state="idle" size={n} />
                ))}
                <span className="text-[12px] text-fg-3">Sizes 28 / 48 / 72</span>
              </div>
            </GlassCard>
          </Section>

          {/* Color */}
          <Section title="Color tokens" desc="Accent appears at most once or twice per viewport. Everything else is grayscale. fg-3 is lifted from #71717A to pass AA on every surface.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SWATCHES.map((g) => (
                <Card key={g.group} className="p-4">
                  <div className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">{g.group}</div>
                  <ul className="flex flex-col gap-2">
                    {g.items.map(([name, hex]) => (
                      <li key={name} className="flex items-center gap-3">
                        <span className="size-6 rounded-[6px] border border-border-strong" style={{ background: hex }} />
                        <span className="text-[13px] text-fg">{name}</span>
                        <span className="ml-auto font-mono text-[11px] text-fg-3">{hex}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          </Section>

          {/* Type */}
          <Section title="Typography" desc="Geist for UI, Geist Mono for every number that matters. Headings 600 / -0.03em.">
            <Card className="flex flex-col gap-6 p-8">
              <SilverHeading as="p" size="hero">Rehearse your next interview</SilverHeading>
              <SilverHeading as="p" size="display">Display 48 · silver</SilverHeading>
              <SilverHeading as="p" size="title">Page title 36</SilverHeading>
              <SilverHeading as="p" size="section">Section 24</SilverHeading>
              <p className="text-[16px] text-fg">Body 16. A voice AI interviewer that listens, follows up, and tells you exactly where you lost the room.</p>
              <p className="text-[14px] text-fg-2">UI 14. Secondary copy and form labels sit here at a quieter tone.</p>
              <p className="text-[12px] text-fg-3">Caption 12. Hints, timestamps and metadata.</p>
              <div className="flex flex-wrap items-baseline gap-x-10 gap-y-3 border-t border-border pt-6 font-mono">
                <MonoNumber value={42} prefix="◆ " suffix=" credits" className="text-[20px] text-fg" />
                <MonoNumber value="12:48" className="text-[20px] text-fg" />
                <MonoNumber value={620} suffix=" ms" className="text-[20px] text-success" />
                <MonoNumber value={84} suffix="/100" className="text-[20px] text-fg" countUp />
                <MonoNumber value={1234567} className="text-[20px] text-fg-2" format={{ useGrouping: true }} />
              </div>
            </Card>
          </Section>

          {/* Buttons */}
          <Section title="Buttons" desc="40px height, 14px medium, visible focus ring. Hover any button to see its glow / lift.">
            <Card className="overflow-x-auto p-0">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border text-[12px] font-medium uppercase tracking-[0.08em] text-fg-3">
                    {["Variant", "Default", "Focus", "Disabled", "Loading"].map((h) => (
                      <th key={h} className="px-5 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(["primary", "secondary", "ghost", "subtle", "danger"] as const).map((v) => (
                    <tr key={v} className="border-b border-border last:border-0">
                      <td className="px-5 py-4 font-mono text-[12px] text-fg-2">{v}</td>
                      <td className="px-5 py-4"><Button variant={v}>Start interview</Button></td>
                      <td className="px-5 py-4">
                        <Button variant={v} className="ring-2 ring-ring ring-offset-2 ring-offset-bg">Start interview</Button>
                      </td>
                      <td className="px-5 py-4"><Button variant={v} disabled>Start interview</Button></td>
                      <td className="px-5 py-4"><Button variant={v} loading>Starting</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small 32</Button>
              <Button>Medium 40</Button>
              <Button size="lg">Large 44</Button>
              <Button size="icon" variant="ghost" aria-label="Add"><Plus /></Button>
              <Button size="icon-sm" variant="subtle" aria-label="Settings"><Settings /></Button>
              <Button variant="primary"><Sparkles /> With icon</Button>
              <Button variant="link">Link style</Button>
            </div>
          </Section>

          {/* Forms */}
          <Section title="Form controls" desc="Inputs sit on surface-2 with an inner highlight; focus lights the border and a soft ring.">
            <div className="grid gap-6 lg:grid-cols-2">
              <GlassCard className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" placeholder="you@company.com" type="email" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bad">Password</Label>
                  <Input id="bad" type="password" defaultValue="short" aria-invalid="true" aria-describedby="bad-msg" />
                  <p id="bad-msg" className="text-[12px] text-danger">Use at least 8 characters.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="dis">Disabled</Label>
                  <Input id="dis" disabled placeholder="Not editable" />
                </div>
              </GlassCard>
              <GlassCard className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label>Interview type</Label>
                  <Select defaultValue="system">
                    <SelectTrigger aria-label="Interview type"><SelectValue placeholder="Choose…" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="technical">Technical</SelectItem>
                      <SelectItem value="behavioral">Behavioral</SelectItem>
                      <SelectItem value="system">System design</SelectItem>
                      <SelectItem value="mixed">Mixed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="jd">Job description</Label>
                  <Textarea id="jd" placeholder="Paste the JD to tailor follow-up questions…" />
                </div>
              </GlassCard>
            </div>
          </Section>

          {/* Overlays */}
          <Section title="Overlays & navigation" desc="Dialog, dropdown, tooltip, tabs, toasts and the ⌘K palette.">
            <div className="flex flex-wrap items-center gap-3">
              <Dialog>
                <DialogTrigger asChild><Button variant="ghost">Open dialog</Button></DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>End interview?</DialogTitle>
                    <DialogDescription>Your transcript is saved and the report will be ready in about a minute.</DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="ghost">Keep going</Button></DialogClose>
                    <DialogClose asChild><Button variant="danger">End interview</Button></DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost"><User /> Account</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>signed in</DropdownMenuLabel>
                  <DropdownMenuItem><User /> Profile</DropdownMenuItem>
                  <DropdownMenuItem><CreditCard /> Billing</DropdownMenuItem>
                  <DropdownMenuItem><Settings /> Settings <DropdownMenuShortcut>⌘,</DropdownMenuShortcut></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem destructive><LogOut /> Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Tooltip>
                <TooltipTrigger asChild><Button variant="subtle" size="icon" aria-label="Microphone"><Mic /></Button></TooltipTrigger>
                <TooltipContent>Mute <Kbd className="ml-1.5">M</Kbd></TooltipContent>
              </Tooltip>

              <Button variant="ghost" onClick={() => setPaletteOpen(true)}><CommandIcon /> Command palette</Button>
              <Button variant="subtle" onClick={() => toast("Report ready", { description: "Senior Backend · 30 min" })}>Toast</Button>
              <Button variant="subtle" onClick={() => toast.error("Connection lost", { description: "Reconnecting…" })}>Error toast</Button>
            </div>

            <Tabs defaultValue="profile">
              <TabsList>
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="audio">Audio</TabsTrigger>
                <TabsTrigger value="providers">AI providers</TabsTrigger>
                <TabsTrigger value="data" disabled>Data</TabsTrigger>
              </TabsList>
              <TabsContent value="profile"><Card className="p-5 text-fg-2">Name, avatar, target role and experience level.</Card></TabsContent>
              <TabsContent value="audio"><Card className="p-5 text-fg-2">Input and output devices, mic test, noise suppression.</Card></TabsContent>
              <TabsContent value="providers"><Card className="p-5 text-fg-2">Default LLM / STT / TTS with latency and cost badges.</Card></TabsContent>
            </Tabs>
          </Section>

          {/* Status */}
          <Section title="Badges, progress & loading" desc="Muted semantic colors, never neon. Skeletons shimmer in graphite: no page spinners.">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="flex flex-col gap-6 p-6">
                <div className="flex flex-wrap gap-2">
                  <Badge>Neutral</Badge>
                  <Badge variant="accent" dot>Most popular</Badge>
                  <Badge variant="success" dot>Ready</Badge>
                  <Badge variant="warning" dot>Processing</Badge>
                  <Badge variant="danger" dot>Failed</Badge>
                  <Badge variant="info">Info</Badge>
                  <Badge variant="outline">Outline</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge mono>~450ms</Badge>
                  <Badge mono variant="success">Free</Badge>
                  <Badge mono variant="accent">Best quality</Badge>
                  <Badge mono variant="warning">◆ 8 credits</Badge>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px] text-fg-2">
                    <span>Analysing session</span><MonoNumber value={progress} suffix="%" className="text-fg" />
                  </div>
                  <Progress value={progress} aria-label="Analysis progress" />
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setProgress((p) => Math.max(0, p - 16))}>−</Button>
                    <Button size="sm" variant="ghost" onClick={() => setProgress((p) => Math.min(100, p + 16))}>+</Button>
                  </div>
                </div>
              </Card>
              <Card className="flex flex-col gap-4 p-6" aria-busy="true">
                <div className="flex items-center gap-4">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-1/3" /></div>
                </div>
                <Skeleton className="h-24 w-full" />
                <div className="flex gap-3"><Skeleton className="h-3 w-1/4" /><Skeleton className="h-3 w-1/5" /></div>
              </Card>
            </div>
          </Section>

          {/* Cards & stats */}
          <Section title="Cards & stats" desc="Solid Card for density, GlassCard over glow. One focal card per page gets the glow.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Interviews" value={24} delta={4} deltaSuffix=" this wk" icon={<Activity />} trend={[3, 4, 4, 6, 5, 8, 9]} countUp />
              <StatCard label="Practice time" value={9.5} suffix=" h" format={{ maximumFractionDigits: 1 }} delta={1.2} hint="vs last month" icon={<Clock />} />
              <StatCard label="Avg score" value={78} suffix="/100" delta={-2} hint="last 5 sessions" icon={<Target />} trend={[82, 80, 79, 81, 77, 78]} />
              <StatCard label="Loading" value={0} loading />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <Card interactive className="cursor-pointer">
                <CardHeader><CardTitle>Card · interactive</CardTitle><CardDescription>Border and surface lighten on hover.</CardDescription></CardHeader>
                <CardContent className="text-fg-2">Solid graphite, 1px border, inner highlight.</CardContent>
              </Card>
              <GlassCard interactive>
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">GlassCard</h3>
                <p className="mt-1 text-[13px] text-fg-2">60% surface, 16px blur, lifts 1px on hover.</p>
              </GlassCard>
              <div className="relative">
                <GlowBackdrop size={420} intensity={0.6} className="left-1/2 top-1/2" />
                <GlassCard glow highlighted className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Pro</h3>
                    <Badge variant="accent">Most popular</Badge>
                  </div>
                  <div className="flex items-baseline gap-1.5"><MonoNumber value={200} className="text-[34px] font-medium tracking-[-0.04em]" /><span className="text-fg-3">credits</span></div>
                  <Button>Buy Pro</Button>
                </GlassCard>
              </div>
            </div>
          </Section>

          {/* Chart */}
          <Section title="Charts (Recharts)" desc="Themed to tokens: silver line, violet fill, mono ticks. Score ramp is silver → violet.">
            <Card className="p-6">
              <div className="mb-4 flex items-end justify-between">
                <div><CardTitle>Score over time</CardTitle><CardDescription>Last 11 sessions</CardDescription></div>
                <MonoNumber value={84} className="text-[28px] font-medium tracking-[-0.04em]" />
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer>
                  <AreaChart data={SERIES} margin={{ left: -16, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor={chart.violet} stopOpacity={0.28} />
                        <stop offset="1" stopColor={chart.violet} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={chart.grid} />
                    <XAxis dataKey="session" tick={chart.tick} axisLine={false} tickLine={false} />
                    <YAxis domain={[40, 100]} tick={chart.tick} axisLine={false} tickLine={false} />
                    <RTooltip {...chart.tooltip} />
                    <Area type="monotone" dataKey="score" stroke={chart.silver} strokeWidth={1.75} fill="url(#fill)" dot={false} isAnimationActive={false} activeDot={{ r: 4, fill: chart.text, stroke: chart.violet, strokeWidth: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Section>

          {/* Accordion + empty + header */}
          <Section title="Accordion, empty state & page header">
            <div className="grid items-start gap-6 lg:grid-cols-2">
              <Card className="px-6">
                <Accordion type="single" collapsible defaultValue="a">
                  <AccordionItem value="a">
                    <AccordionTrigger>How are credits spent?</AccordionTrigger>
                    <AccordionContent>1 credit equals 1 interview minute. Analysis is included, and unused minutes are refunded if a session fails.</AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="b">
                    <AccordionTrigger>Can I swap the AI models?</AccordionTrigger>
                    <AccordionContent>Yes. Pick any LLM, STT and TTS provider in Advanced. Defaults are pre-selected.</AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="c">
                    <AccordionTrigger>Is my audio stored?</AccordionTrigger>
                    <AccordionContent>Only if you choose a retention window. You can also delete everything at any time.</AccordionContent>
                  </AccordionItem>
                </Accordion>
              </Card>
              <EmptyState
                title="No interviews yet"
                description="Run your first mock interview and your scorecard will appear here."
                action={<Button><Mic /> Start interview</Button>}
              />
            </div>
            <Card className="p-8">
              <PageHeader
                eyebrow="Dashboard"
                title="Good evening"
                description="Your readiness is trending up. Your system-design follow-ups are the weakest area, so try a 15-minute drill."
                actions={<><Button variant="ghost"><History /> History</Button><Button><Plus /> New interview</Button></>}
              />
            </Card>
          </Section>
        </main>

        <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen}>
          <CommandInput placeholder="Search pages and actions…" />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="Navigate">
              <CommandItem onSelect={() => setPaletteOpen(false)}><Activity /> Dashboard</CommandItem>
              <CommandItem onSelect={() => setPaletteOpen(false)}><History /> History</CommandItem>
              <CommandItem onSelect={() => setPaletteOpen(false)}><CreditCard /> Credits</CommandItem>
            </CommandGroup>
            <CommandGroup heading="Actions">
              <CommandItem onSelect={() => { setPaletteOpen(false); toast("New interview"); }}><Plus /> New interview</CommandItem>
            </CommandGroup>
          </CommandList>
        </CommandDialog>
      </div>
    </TooltipProvider>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.28, ease: EASE }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="text-section text-fg">{title}</h2>
        {desc && <p className="max-w-2xl text-[14px] leading-relaxed text-fg-2">{desc}</p>}
      </div>
      {children}
    </motion.section>
  );
}
