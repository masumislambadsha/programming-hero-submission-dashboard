import Link from "next/link";
import { PAGINATION } from "@ph/shared";
import type { PaginationMeta, SubmissionStatus } from "@/types";
import { Button } from "@/components/ui/button";

/** Prev/Next links that preserve the active status filter in the URL. */
export function PaginationNav({
  pagination,
  status,
}: {
  pagination: PaginationMeta;
  status?: SubmissionStatus;
}) {
  const { page, totalPages, total } = pagination;
  // Keep every active filter (status + page size) in the URL.
  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (pagination.limit !== PAGINATION.DEFAULT_LIMIT) params.set("limit", String(pagination.limit));
    params.set("page", String(p));
    return `/mentor?${params.toString()}`;
  };

  return (
    <div className="flex items-center justify-between gap-4 pt-2">
      <p className="text-sm text-muted-foreground">
        Showing page <span className="font-medium text-foreground">{page}</span> of{" "}
        <span className="font-medium text-foreground">{totalPages}</span> · {total} submissions
      </p>
      <div className="flex gap-2">
        {page > 1 ? (
          <Button
            render={<Link href={hrefFor(page - 1)} />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="border-border hover:border-primary/40 hover:text-primary"
          >
            ← Prev
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled className="border-border">
            ← Prev
          </Button>
        )}
        {page < totalPages ? (
          <Button
            render={<Link href={hrefFor(page + 1)} />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="border-border hover:border-primary/40 hover:text-primary"
          >
            Next →
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled className="border-border">
            Next →
          </Button>
        )}
      </div>
    </div>
  );
}
