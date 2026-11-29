import * as React from "react";
import { Badge } from "@/components/ui/badge";
import type { SessionStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: SessionStatus }) {
  switch (status) {
    case "completed":
      return <Badge variant="success" dot>Ready</Badge>;
    case "evaluating":
      return (
        <Badge variant="info">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-current" />
          Processing
        </Badge>
      );
    case "live":
      return <Badge variant="accent" dot>In progress</Badge>;
    case "created":
      return <Badge variant="neutral" dot>Not started</Badge>;
    case "eval_failed":
      return <Badge variant="danger" dot>Failed</Badge>;
    case "failed":
      return <Badge variant="danger" dot>Failed, no charge</Badge>;
    case "empty":
      return <Badge variant="neutral">Empty</Badge>;
  }
}
