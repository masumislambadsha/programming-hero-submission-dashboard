import type { Submission } from "@/types";
import { StatusBadge } from "@/components/ui/status-badge";
import Link from "next/link";
import { ReviewActions } from "./review-actions";
import { SubmissionDetails } from "./submission-details";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function SubmissionsTable({ items, page = 1 }: { items: Submission[]; page?: number }) {
  if (items.length === 0) {
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-border/70 bg-card/50 py-16 text-center">
        <p className="text-4xl">🔍</p>
        <p className="mt-3 font-heading font-medium">Nothing here</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {page > 1 ? "This page is past the end of the results." : "No submissions match this filter."}
        </p>
        {page > 1 && (
          <Link href="/mentor" className="mt-3 text-sm text-primary hover:underline">
            Back to the first page
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
      <Table>
        <TableHeader>
          <TableRow className="border-border/70 hover:bg-transparent">
            <TableHead className="pl-5 text-muted-foreground">Student</TableHead>
            <TableHead className="text-muted-foreground">Project</TableHead>
            <TableHead className="hidden md:table-cell text-muted-foreground">Submitted</TableHead>
            <TableHead className="text-muted-foreground">Status</TableHead>
            <TableHead className="pr-5 text-right text-muted-foreground">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((s) => (
            <TableRow key={s.id} className="border-border/50 transition-colors hover:bg-primary/5">
              <TableCell className="pl-5">
                <p className="font-medium">{s.student?.name}</p>
                <p className="text-xs text-muted-foreground">{s.student?.email}</p>
              </TableCell>
              <TableCell>
                <a
                  href={s.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-sm font-medium text-foreground hover:text-primary hover:underline"
                >
                  {s.projectName} ↗
                </a>
                {s.liveUrl && (
                  <a
                    href={s.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-2 text-xs text-primary/80 hover:underline"
                  >
                    live
                  </a>
                )}
              </TableCell>
              <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                {formatDate(s.createdAt)}
                {s.reviewer && s.status !== "PENDING" && (
                  <p className="text-xs">
                    by <span className="text-foreground/80">{s.reviewer.name}</span>
                  </p>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={s.status} />
              </TableCell>
              <TableCell className="pr-5 text-right">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <SubmissionDetails submission={s} />
                  {/* PENDING can go either way; a decided item can be flipped. */}
                  {s.status !== "APPROVED" && (
                    <ReviewActions
                      submissionId={s.id}
                      projectName={s.projectName}
                      action="APPROVED"
                    />
                  )}
                  {s.status !== "REJECTED" && (
                    <ReviewActions
                      submissionId={s.id}
                      projectName={s.projectName}
                      action="REJECTED"
                    />
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
