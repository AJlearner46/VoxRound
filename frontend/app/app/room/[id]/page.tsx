"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ApiError, getOptions, getSession } from "@/lib/api";
import { useAsync } from "@/lib/use-async";
import type { InterviewType, Stage } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { RoomMessage, RoomSkeleton } from "@/components/room/screens";
import { RoomView } from "@/components/room/room-view";

const DEFAULT_STAGES: Record<InterviewType, Stage[]> = {
  mixed: ["intro", "resume", "technical", "behavioral", "wrapup"],
  technical: ["intro", "resume", "technical", "wrapup"],
  system_design: ["intro", "resume", "technical", "wrapup"],
  behavioral: ["intro", "resume", "behavioral", "wrapup"],
};

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const session = useAsync(() => getSession(id), [id]);
  const options = useAsync(getOptions, []);

  if (session.error && !session.data) {
    const notFound = session.error instanceof ApiError && session.error.status === 404;
    return (
      <RoomMessage
        role="alert"
        title={notFound ? "Interview not found" : "Couldn't load this interview"}
        body={notFound ? "It may have been deleted, or it belongs to another account." : session.error.message}
        actions={
          <>
            {!notFound && <Button onClick={session.reload}>Try again</Button>}
            <Button asChild variant={notFound ? "primary" : "ghost"}>
              <Link href="/app/new">Start a new interview</Link>
            </Button>
          </>
        }
      />
    );
  }

  // Wait for options too (for the stage list); if they fail we fall back to the built-in stage order.
  if (!session.data || (options.loading && !options.error)) return <RoomSkeleton />;

  const s = session.data;
  if (s.status !== "created" && s.status !== "live") {
    return (
      <RoomMessage
        title="This interview has already ended"
        body="You can read the scorecard or practise again."
        actions={
          <>
            <Button asChild>
              <Link href={`/app/session/${s.id}`}>View report</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href={`/app/new?from=${s.id}`}>Retry same setup</Link>
            </Button>
          </>
        }
      />
    );
  }

  const type = s.config.interview_type ?? "mixed";
  const stages = options.data?.stages?.[type] ?? DEFAULT_STAGES[type] ?? DEFAULT_STAGES.mixed;
  const persona = options.data?.personas.find((p) => p.id === s.config.persona);

  return <RoomView key={s.id} session={s} stages={stages} personaName={persona?.name ?? "Your interviewer"} />;
}
