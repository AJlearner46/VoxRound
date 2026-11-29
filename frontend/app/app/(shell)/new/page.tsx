"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { getOptions, getSession } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAsync } from "@/lib/use-async";
import type { Options, SessionDetail } from "@/lib/types";
import { applyQueryPreset, applySessionPreset, defaultState, loadDraft, type WizardState } from "@/lib/wizard-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/primitives/empty-state";
import { Wizard } from "@/components/wizard/wizard";

export default function NewInterviewPage() {
  return (
    <React.Suspense fallback={<WizardSkeleton />}>
      <Loader />
    </React.Suspense>
  );
}

function Loader() {
  const params = useSearchParams();
  const from = params.get("from");
  const opts = useAsync(getOptions, []);
  const source = useAsync<SessionDetail | null>(() => (from ? getSession(from) : Promise.resolve(null)), [from]);

  if (opts.error && !opts.data) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
        <EmptyState
          title="Couldn't load interview options"
          description={opts.error.message || "Check your connection and try again."}
          action={<Button variant="ghost" onClick={opts.reload}>Try again</Button>}
        />
      </div>
    );
  }
  if (!opts.data || source.loading) return <WizardSkeleton />;

  return (
    <Ready
      key={params.toString()}
      options={opts.data}
      params={params}
      source={source.data}
      sourceFailed={Boolean(from && source.error)}
    />
  );
}

function Ready({
  options,
  params,
  source,
  sourceFailed,
}: {
  options: Options;
  params: URLSearchParams;
  source: SessionDetail | null;
  sourceFailed: boolean;
}) {
  const { user } = useAuth();
  const [initial] = React.useState<WizardState>(() => {
    const base = defaultState(options, user);
    if (source) return applySessionPreset(base, source, options);
    const { state, preset } = applyQueryPreset(base, params, options);
    return preset ? state : loadDraft(base, options);
  });

  return (
    <>
      {sourceFailed && (
        <p role="status" className="mx-auto max-w-6xl px-4 pt-6 text-[13px] text-fg-2 md:px-6">
          We couldn't load that earlier setup, so you're starting fresh.
        </p>
      )}
      <Wizard options={options} initial={initial} />
    </>
  );
}

function WizardSkeleton() {
  return (
    <div className="w-full pt-0" aria-busy="true" aria-label="Loading setup">
      <Skeleton className="mb-8 h-10 w-64" />
      <Skeleton className="mb-8 h-8 w-full max-w-xl" />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-4 rounded-panel border border-border p-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-24 rounded-card" />
            ))}
          </div>
        </div>
        <Skeleton className="hidden h-72 rounded-card md:block" />
      </div>
    </div>
  );
}
