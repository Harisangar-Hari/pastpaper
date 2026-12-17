"use client";

import { ErrorState } from "@/components/error-state";

export function SegmentError({
  error,
  reset,
  title,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
}) {
  return <ErrorState title={title} digest={error.digest} onRetry={reset} />;
}
