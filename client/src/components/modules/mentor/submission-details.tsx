"use client";

import type { Submission } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Everything a mentor needs to read before deciding: full description, links, past notes. */
export function SubmissionDetails({ submission: s }: { submission: Submission }) {
  const feedback = s.feedback ?? [];

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-primary"
          />
        }
      >
        Details
      </DialogTrigger>

      <DialogContent className="max-h-[85vh] overflow-y-auto border-border/70 bg-card sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            {s.projectName} <StatusBadge status={s.status} />
          </DialogTitle>
          <DialogDescription>
            By {s.student?.name} ({s.student?.email}) · submitted {formatDateTime(s.createdAt)}
          </DialogDescription>
        </DialogHeader>

        <p className="whitespace-pre-wrap break-words text-sm text-foreground/90">
          {s.description}
        </p>

        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href={s.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-border bg-muted/50 px-2.5 py-1 font-mono hover:border-primary/50 hover:text-primary"
          >
            ⌨ repo ↗
          </a>
          {s.liveUrl && (
            <a
              href={s.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border bg-muted/50 px-2.5 py-1 font-mono hover:border-primary/50 hover:text-primary"
            >
              🌐 live ↗
            </a>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            Review history
          </p>
          {feedback.length === 0 ? (
            <p className="text-sm text-muted-foreground">No feedback notes yet.</p>
          ) : (
            feedback.map((f) => (
              <div key={f.id} className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="text-sm">{f.comment}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  — {f.reviewer.name}, {formatDateTime(f.createdAt)}
                </p>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
